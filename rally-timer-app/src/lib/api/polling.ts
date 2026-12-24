import { SECOND_MS } from '$lib/domain/common/duration';

/** How often admin pages look for changes made elsewhere. */
export const POLL_INTERVAL_MS = 5 * SECOND_MS;

/**
 * Runs `refresh` now and then at an interval. A failed refresh is skipped: the
 * page keeps showing what it has until the next one. Returns a cleanup function.
 */
export function startPolling(
	refresh: () => Promise<unknown>,
	intervalMs = POLL_INTERVAL_MS
): () => void {
	const run = (): void => {
		refresh().catch((e) => console.warn('Refresh failed', e));
	};
	run();
	const timer = setInterval(run, intervalMs);
	return () => clearInterval(timer);
}
