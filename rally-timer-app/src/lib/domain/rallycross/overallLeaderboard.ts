import { positionToPoints } from '$lib/domain/common/scoring';
import { minOrNull, roundedMedian, sum } from '$lib/domain/common/stats';

import type { HeatResult, OverallResult } from './heat';
import { heatResultComparator } from './heatResults';
import { timedLaps } from './laps';

export type BestTotal = { best_total_ms: number | null; best_total_laps: number | null };

/** More laps first, then faster time; no best total sorts last. */
export function compareBestTotals(a: BestTotal, b: BestTotal): number {
	if (a.best_total_ms === null || b.best_total_ms === null) {
		return (a.best_total_ms === null ? 1 : 0) - (b.best_total_ms === null ? 1 : 0);
	}
	const byLaps = (b.best_total_laps ?? 0) - (a.best_total_laps ?? 0);
	return byLaps !== 0 ? byLaps : a.best_total_ms - b.best_total_ms;
}

/** Returns driver_id → points for one heat, ranked overall (all classes together). */
export function computeHeatPoints(heatResults: HeatResult[]): Map<number, number> {
	const ranked = [...heatResults].sort(heatResultComparator);
	return new Map(ranked.map((r, i) => [r.driver_id, positionToPoints(i + 1, ranked.length)]));
}

/** The driver's best timed finish; undefined when they have none. */
function bestHeat(results: HeatResult[]): HeatResult | undefined {
	const total = (r: HeatResult): BestTotal => ({
		best_total_ms: r.total_ms,
		best_total_laps: r.lap_count
	});
	return results
		.filter((r) => r.finished && !r.dnf && r.total_ms !== null)
		.sort((a, b) => compareBestTotals(total(a), total(b)))[0];
}

/** Event standings: heat points, then best heat total. */
export function buildOverallLeaderboard(allHeatResults: HeatResult[]): OverallResult[] {
	const heatPoints = [...Map.groupBy(allHeatResults, (r) => r.heat_number).values()].map(
		computeHeatPoints
	);
	const byDriver = Map.groupBy(allHeatResults, (r) => r.driver_id);

	const leaderboard = [...byDriver].map(([driver_id, results]): OverallResult => {
		const best = bestHeat(results);
		return {
			driver_id,
			driver_name: results[0].driver_name,
			class_id: results[0].class_id,
			class_name: results[0].class_name,
			driver_uuid: '',
			total_points: sum(heatPoints.map((points) => points.get(driver_id) ?? 0)),
			best_total_ms: best?.total_ms ?? null,
			best_total_laps: best?.lap_count ?? null,
			best_total_full_distance: best?.laps_down === 0,
			best_lap_ms: minOrNull(results.flatMap((r) => r.best_lap_ms ?? [])),
			median_lap_ms: roundedMedian(results.flatMap((r) => timedLaps(r.laps))),
			best_heat_number: best?.heat_number ?? null,
			heat_results: results
		};
	});
	return leaderboard.sort(
		(a, b) =>
			b.total_points - a.total_points ||
			compareBestTotals(a, b) ||
			a.driver_name.localeCompare(b.driver_name)
	);
}
