import { minOrNull, sum } from '$lib/domain/common/stats';

import type { HeatEntry, HeatResult, OverallStanding } from './heat';
import { computeLaps, lapEndTimes, timedLaps } from './laps';

/**
 * When the chequered flag falls: the moment the first racing driver completes the
 * required laps. Every other driver's heat ends at their next crossing after it.
 * Null while nobody has completed the distance.
 */
export function chequeredFlagMs(
	entries: Pick<HeatEntry, 'ts_ms' | 'dnf' | 'passes' | 'manual_position'>[],
	requiredLaps: number,
	cooldownMs: number
): number | null {
	const finishTimes = entries
		.filter((e) => !e.dnf && e.manual_position === null)
		.map((e) => lapEndTimes(e.ts_ms, computeLaps(e.passes, e.ts_ms, cooldownMs)))
		.filter((ends) => ends.length >= requiredLaps)
		.map((ends) => ends[requiredLaps - 1]);
	return minOrNull(finishTimes);
}

/** The laps that count, and whether they end the driver's heat. */
export function lapsUntilFlag(
	entry: HeatEntry,
	requiredLaps: number,
	cooldownMs: number,
	flagMs: number | null
): { laps: number[]; finished: boolean } {
	// A driver stops accumulating laps once the required number is reached, or at
	// the first crossing after the chequered flag (the leader finishing).
	const laps = computeLaps(entry.passes, entry.ts_ms, cooldownMs).slice(0, requiredLaps);
	const flagLap =
		flagMs === null ? -1 : lapEndTimes(entry.ts_ms, laps).findIndex((end) => end >= flagMs);
	if (flagLap !== -1) return { laps: laps.slice(0, flagLap + 1), finished: true };
	return { laps, finished: laps.length >= requiredLaps };
}

export function computeHeatResult(
	entry: HeatEntry,
	heatNumber: number,
	requiredLaps: number,
	cooldownMs: number,
	flagMs: number | null = null
): HeatResult {
	const driver = {
		driver_id: entry.driver_id,
		driver_name: entry.driver_name,
		class_id: entry.class_id,
		class_name: entry.class_name,
		tag: entry.tag,
		heat_number: heatNumber
	};
	if (entry.manual_position !== null) {
		return {
			...driver,
			laps: [],
			lap_count: 0,
			total_ms: null,
			best_lap_ms: null,
			finished: true,
			laps_down: null,
			dnf: false,
			dnf_time_ms: null,
			manual_position: entry.manual_position
		};
	}
	const { laps, finished } = lapsUntilFlag(entry, requiredLaps, cooldownMs, flagMs);
	return {
		...driver,
		laps,
		lap_count: laps.length,
		total_ms: finished ? sum(laps) : null,
		best_lap_ms: minOrNull(timedLaps(laps)),
		finished,
		laps_down: finished ? requiredLaps - laps.length : null,
		dnf: entry.dnf,
		dnf_time_ms: entry.dnf_time_ms,
		manual_position: null
	};
}

/** Time of the last completed lap: the final time for a driver who did not finish. */
export function heatElapsedMs(result: Pick<HeatResult, 'laps'>): number | null {
	return result.laps.length ? sum(result.laps) : null;
}

export function heatResultComparator(a: HeatResult, b: HeatResult): number {
	// 1. Finishers first: most laps (lapped drivers finish behind), then time
	if (a.finished && b.finished) {
		if (a.manual_position !== null && b.manual_position !== null)
			return a.manual_position - b.manual_position;
		if (a.lap_count !== b.lap_count) return b.lap_count - a.lap_count;
		return (a.total_ms ?? 0) - (b.total_ms ?? 0);
	}
	if (a.finished) return -1;
	if (b.finished) return 1;

	// 2. Everyone else (DNF or still running): most finished laps first, then the
	// time of the last completed lap. No time penalty is added for a DNF.
	if (a.lap_count !== b.lap_count) return b.lap_count - a.lap_count;
	const aMs = heatElapsedMs(a);
	const bMs = heatElapsedMs(b);
	if (aMs !== null && bMs !== null && aMs !== bMs) return aMs - bMs;
	return a.driver_name.localeCompare(b.driver_name);
}

/** Results of one heat, best first. */
export function buildHeatLeaderboard(
	entries: HeatEntry[],
	heatNumber: number,
	requiredLaps: number,
	cooldownMs: number
): HeatResult[] {
	const flagMs = chequeredFlagMs(entries, requiredLaps, cooldownMs);
	return entries
		.map((entry) => computeHeatResult(entry, heatNumber, requiredLaps, cooldownMs, flagMs))
		.sort(heatResultComparator);
}

/** Returns all HeatResults for one heat number, collected from the leaderboard and sorted. */
export function getHeatResults(leaderboard: OverallStanding[], heatNumber: number): HeatResult[] {
	return leaderboard
		.flatMap((driver) => driver.heat_results)
		.filter((result) => result.heat_number === heatNumber)
		.sort(heatResultComparator);
}

export type RxFinisher = { driver_id: number; driver_name: string; position: number };

/**
 * Drivers in a heat (results sorted by heatResultComparator) who have finished
 * but are not yet in `announced`, with their finishing position.
 */
export function newFinishers(results: HeatResult[], announced: readonly number[]): RxFinisher[] {
	return results
		.filter((r) => r.finished)
		.map((r, i) => ({ driver_id: r.driver_id, driver_name: r.driver_name, position: i + 1 }))
		.filter((finisher) => !announced.includes(finisher.driver_id));
}
