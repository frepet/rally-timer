import { minOrNull } from './stats';

// How a race over a number of laps ends. Every driver or team is given as the
// times at which its laps ended.

/** When the first one completes the distance; null while nobody has. */
export function flagTime(lapEnds: number[][], requiredLaps: number): number | null {
	return minOrNull(
		lapEnds.filter((ends) => ends.length >= requiredLaps).map((ends) => ends[requiredLaps - 1])
	);
}

/**
 * How many laps count, and whether the last of them ended the race: at the
 * full distance, or at the first lap that ends at or after the flag.
 */
export function countLaps(
	lapEnds: number[],
	requiredLaps: number,
	flagMs: number | null
): { count: number; finished: boolean } {
	const withinDistance = lapEnds.slice(0, requiredLaps);
	const flagLap = flagMs === null ? -1 : withinDistance.findIndex((end) => end >= flagMs);
	if (flagLap !== -1) return { count: flagLap + 1, finished: true };
	return { count: withinDistance.length, finished: withinDistance.length >= requiredLaps };
}
