import type { HeatEntry } from './heat';
import { chequeredFlagMs, lapsUntilFlag } from './heatResults';
import { lapEndTimes } from './laps';

/** Whether a pass ended a lap, and if not, why. */
export type PassStatus = 'counted' | 'cooldown' | 'after-finish';

/** What became of each of the drivers' passes in a heat, by driver id. */
export function heatPassStatuses(
	entries: HeatEntry[],
	requiredLaps: number,
	cooldownMs: number
): Map<number, { timestamp: number; status: PassStatus }[]> {
	const flagMs = chequeredFlagMs(entries, requiredLaps, cooldownMs);
	return new Map(
		entries.map((entry) => {
			const { laps, finished } = lapsUntilFlag(entry, requiredLaps, cooldownMs, flagMs);
			const lapEnds = lapEndTimes(entry.ts_ms, laps);
			const finishMs = finished ? lapEnds.at(-1) : undefined;
			const status = (timestamp: number): PassStatus => {
				if (lapEnds.includes(timestamp)) return 'counted';
				return finishMs !== undefined && timestamp > finishMs ? 'after-finish' : 'cooldown';
			};
			return [
				entry.driver_id,
				entry.passes.map((timestamp) => ({ timestamp, status: status(timestamp) }))
			];
		})
	);
}
