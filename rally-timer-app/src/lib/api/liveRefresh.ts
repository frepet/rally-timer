import { SECOND_MS } from '$lib/domain/common/duration';

import { onGatePass } from './serverEvents';

const FALLBACK_INTERVAL_MS = 10 * SECOND_MS;
/** Cars often pass in bunches, and a gate uploads its passes in batches. */
const PASS_DEBOUNCE_MS = 150;

/**
 * Live-refresh driver for result pages.
 *
 * Invokes `refresh` right away and then (debounced) whenever a pass arrives on
 * the gate-event SSE stream, so times appear immediately. A slow fallback poll
 * still runs to pick up non-gate changes (manual edits by other admins) and
 * to recover if the stream drops.
 *
 * Refreshes are serialised: if one is still in flight when another is
 * triggered, a single follow-up run is coalesced afterwards. This prevents the
 * debounce and the fallback poll from issuing overlapping fetches whose
 * responses could resolve out of order and clobber fresh state with stale data.
 *
 * A failed refresh is skipped; the page keeps what it has until the next one.
 *
 * Returns a cleanup function.
 */
export function startLiveRefresh(refresh: () => Promise<unknown>, eventId?: number): () => void {
	let debounce: ReturnType<typeof setTimeout> | null = null;
	let running = false;
	let pending = false;
	let closed = false;

	async function run(): Promise<void> {
		if (running) {
			pending = true;
			return;
		}
		running = true;
		try {
			do {
				pending = false;
				await refresh();
			} while (pending && !closed);
		} catch (e) {
			console.warn('Refresh failed', e);
		} finally {
			running = false;
		}
	}

	const stopListening = onGatePass(() => {
		if (debounce) clearTimeout(debounce);
		debounce = setTimeout(run, PASS_DEBOUNCE_MS);
	}, eventId);
	const timer = setInterval(run, FALLBACK_INTERVAL_MS);
	run();

	return () => {
		closed = true;
		stopListening();
		clearInterval(timer);
		if (debounce) clearTimeout(debounce);
	};
}
