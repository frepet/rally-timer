import { minOrNull } from '$lib/domain/common/stats';

import type { RelayLap } from './race';

/** When the first team completes the required laps; null until someone has. */
export function relayFlagMs(teamLaps: RelayLap[][], requiredLaps: number): number | null {
	const finishes = teamLaps
		.filter((laps) => laps.length >= requiredLaps)
		.map((laps) => laps[requiredLaps - 1].end_ms);
	return minOrNull(finishes);
}

/** A team's counted laps: capped at the distance, or ended by its first lap after the flag. */
export function lapsUntilFinish(
	laps: RelayLap[],
	requiredLaps: number,
	flagMs: number | null
): { laps: RelayLap[]; finished: boolean } {
	const capped = laps.slice(0, requiredLaps);
	const flagLap = flagMs === null ? -1 : capped.findIndex((l) => l.end_ms >= flagMs);
	const counted = flagLap === -1 ? capped : capped.slice(0, flagLap + 1);
	return { laps: counted, finished: counted.length >= requiredLaps || flagLap !== -1 };
}
