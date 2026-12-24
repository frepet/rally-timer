import { SECOND_MS } from '$lib/domain/common/duration';

import { serialized } from './serialized';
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
 * Refreshes never overlap, or their answers could arrive out of order and
 * replace fresh state with stale data.
 *
 * A failed refresh is skipped; the page keeps what it has until the next one.
 *
 * Returns a cleanup function.
 */
export function startLiveRefresh(refresh: () => Promise<unknown>, eventId?: number): () => void {
	let debounce: ReturnType<typeof setTimeout> | null = null;
	let closed = false;
	const refreshOnce = serialized(async () => {
		if (!closed) await refresh();
	});

	const run = (): void => {
		refreshOnce().catch((e) => console.warn('Refresh failed', e));
	};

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
