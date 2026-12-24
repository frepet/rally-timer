import type { HeatEntry } from './heat';
import { buildHeatLeaderboard } from './heatResults';

/** Whether every racing driver has taken the chequered flag with the passes up to `untilMs`. */
function isCompleteAt(
	entries: HeatEntry[],
	untilMs: number,
	requiredLaps: number,
	cooldownMs: number
): boolean {
	const soFar = entries.map((entry) => ({
		...entry,
		passes: entry.passes.filter((pass) => pass <= untilMs)
	}));
	return buildHeatLeaderboard(soFar, 0, requiredLaps, cooldownMs)
		.filter((result) => !result.dnf)
		.every((result) => result.finished);
}

/**
 * The time of the pass that completed the heat, or null while a driver is still
 * racing. Passes can arrive late and out of order, so every pass is tried in
 * time order: the heat is over at the first one after which nobody is left.
 */
export function heatCompletedAt(
	entries: HeatEntry[],
	requiredLaps: number,
	cooldownMs: number
): number | null {
	const passes = entries.filter((entry) => !entry.dnf).flatMap((entry) => entry.passes);
	const candidates = [...new Set(passes)].sort((a, b) => a - b);
	return (
		candidates.find((timestamp) => isCompleteAt(entries, timestamp, requiredLaps, cooldownMs)) ??
		null
	);
}
