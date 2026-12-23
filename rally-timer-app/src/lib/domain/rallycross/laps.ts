import { filterTimestampsByCooldown } from '$lib/domain/common/passes';

/** Lap times from the start signal: lap 1 ends at the first crossing after it. */
export function computeLaps(passes: number[], startedAt: number, cooldownMs: number): number[] {
	const crossings = filterTimestampsByCooldown(
		passes.filter((pass) => pass >= startedAt),
		cooldownMs
	);
	return crossings.map((crossing, i) => crossing - (i === 0 ? startedAt : crossings[i - 1]));
}

/** Absolute timestamps at which each lap ended. */
export function lapEndTimes(startMs: number, laps: number[]): number[] {
	let t = startMs;
	return laps.map((lap) => (t += lap));
}

/**
 * The laps that count for best and median lap. The first (out) lap runs from
 * the start line to the gate, so it is not comparable with the others.
 */
export function timedLaps(laps: number[]): number[] {
	return laps.slice(1);
}
