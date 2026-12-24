import { formatGap, formatMs, NO_VALUE } from '$lib/domain/common/duration';
import { t } from '$lib/stores/locale.svelte';

type Gap = {
	/** Laps behind the winner; null when unknown. */
	laps_down: number | null;
	/** Time to whoever is ahead on the same lap; null when unknown. */
	delta_ms: number | null;
};

/** `+0:01.23`, or for a lapped driver `+1 lap` and the gap to a driver ahead on the same lap. */
export function gapText({ laps_down, delta_ms }: Gap): string {
	const time = delta_ms ? formatGap(delta_ms) : '';
	if (laps_down) return [t.lapsDown(laps_down), time].filter(Boolean).join(' ');
	return time || '0';
}

/** A total time with its number of laps, when that is known. */
export function timeAndLaps(ms: number | null, laps: number | null): string {
	return ms === null || laps === null ? formatMs(ms) : `${formatMs(ms)} (${laps})`;
}

export function bestTotalGapText(standing: {
	best_total_ms: number | null;
	best_total_laps_down: number | null;
	best_total_delta_ms: number | null;
}): string {
	if (standing.best_total_ms === null) return NO_VALUE;
	return gapText({
		laps_down: standing.best_total_laps_down,
		delta_ms: standing.best_total_delta_ms
	});
}
