import { minOrNull, roundedMedian, sum } from '$lib/domain/common/stats';

import type { HeatResult, OverallStanding } from './heat';
import { heatResultComparator } from './heatResults';
import { timedLaps } from './laps';
import { compareBestTotals, compareStandings, heatPoints, type BestTotal } from './standingsRules';

/** Each driver's position and points in one heat, all classes together, by driver id. */
export function heatPlacings(
	heatResults: HeatResult[]
): Map<number, { position: number; points: number }> {
	const ranked = [...heatResults].sort(heatResultComparator);
	const points = heatPoints(ranked);
	return new Map(ranked.map((r, i) => [r.driver_id, { position: i + 1, points: points[i] }]));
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

/** The event's standings over the given heats. */
export function buildOverallLeaderboard(allHeatResults: HeatResult[]): OverallStanding[] {
	const placings = [...Map.groupBy(allHeatResults, (r) => r.heat_number).values()].map(
		heatPlacings
	);
	const byDriver = Map.groupBy(allHeatResults, (r) => r.driver_id);

	const leaderboard = [...byDriver].map(([driver_id, results]): OverallStanding => {
		const best = bestHeat(results);
		const own = placings.flatMap((heat) => heat.get(driver_id) ?? []);
		return {
			driver_id,
			driver_name: results[0].driver_name,
			class_id: results[0].class_id,
			class_name: results[0].class_name,
			total_points: sum(own.map((placing) => placing.points)),
			best_position: Math.min(...own.map((placing) => placing.position)),
			best_total_ms: best?.total_ms ?? null,
			best_total_laps: best?.lap_count ?? null,
			best_total_full_distance: best?.laps_down === 0,
			best_lap_ms: minOrNull(results.flatMap((r) => r.best_lap_ms ?? [])),
			median_lap_ms: roundedMedian(results.flatMap((r) => timedLaps(r.laps))),
			best_heat_number: best?.heat_number ?? null,
			heat_results: results
		};
	});
	return leaderboard.sort(compareStandings);
}
