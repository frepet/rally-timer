import { roundedMedian } from '$lib/domain/common/stats';

import type { RxDisplay, RxHeatEntryDisplay } from './display';
import { addBestTotalGaps, gapsToDriverAhead } from './gaps';
import type { HeatResult, OverallResult } from './heat';
import { heatElapsedMs, heatResultComparator } from './heatResults';
import { timedLaps } from './laps';

/** Ranks one heat's results (finishers, then DNF/unfinished by laps) and computes deltas. */
export function rankHeatEntries(
	results: Array<HeatResult & { driver_uuid?: string | null }>
): RxHeatEntryDisplay[] {
	const sorted = [...results].sort(heatResultComparator);
	const times = sorted.map((r) => (r.finished ? r.total_ms : heatElapsedMs(r)));
	const gaps = gapsToDriverAhead(
		sorted.map((r, i) => ({ finished: r.finished, lap_count: r.lap_count, ms: times[i] }))
	);
	return sorted.map((r, i) => ({
		driver_uuid: r.driver_uuid ?? null,
		driver_name: r.driver_name,
		class_name: r.class_name,
		position: i + 1,
		dnf: r.dnf,
		total_ms: times[i],
		best_lap_ms: r.best_lap_ms,
		lap_count: r.lap_count,
		laps_down: r.laps_down,
		median_lap_ms: roundedMedian(timedLaps(r.laps)),
		delta_ms: gaps[i],
		rating_delta: null
	}));
}

/** Result page content of an event that is still open, latest heat first. */
export function buildRxDisplay(leaderboard: OverallResult[]): RxDisplay {
	const standings = addBestTotalGaps(
		leaderboard.map((r) => ({
			driver_uuid: r.driver_uuid || null,
			driver_name: r.driver_name,
			class_name: r.class_name,
			total_points: r.total_points,
			best_total_ms: r.best_total_ms,
			best_total_laps: r.best_total_laps,
			best_total_full_distance: r.best_total_full_distance,
			best_lap_ms: r.best_lap_ms,
			median_lap_ms: r.median_lap_ms,
			finished: r.heat_results.some((h) => h.finished && !h.dnf),
			rating: null,
			rating_delta: null
		}))
	);

	const heatResults = leaderboard.flatMap((driver) =>
		driver.heat_results.map((result) => ({
			...result,
			driver_name: driver.driver_name,
			class_name: driver.class_name,
			driver_uuid: driver.driver_uuid || null
		}))
	);
	const heats = [...Map.groupBy(heatResults, (r) => r.heat_number)]
		.sort(([a], [b]) => b - a)
		.map(([number, results]) => ({ number, entries: rankHeatEntries(results) }));

	return { standings, heats };
}
