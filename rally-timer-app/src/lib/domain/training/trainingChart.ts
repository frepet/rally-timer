import { rollingRacePace, segmentRacePace, type TrainingPacePoint } from './racePace';
import type { TrainingDriverResult, TrainingLap } from './training';

export type TrainingChartSeries = {
	driver_id: number;
	driver_name: string;
	best_lap_ms: number;
	cutoff_ms: number | null;
	all_points: TrainingLap[];
	points: TrainingLap[];
	pace_points: TrainingPacePoint[];
	pace_segments: TrainingPacePoint[][];
	current_pace_ms: number;
	excluded_count: number;
};

/** Chart lines per driver; laps more than `maxSlowerPercent` slower than their best are left out. */
export function buildTrainingChartSeries(
	drivers: TrainingDriverResult[],
	maxSlowerPercent: number | null
): TrainingChartSeries[] {
	const threshold =
		maxSlowerPercent === null || !Number.isFinite(maxSlowerPercent)
			? null
			: Math.max(0, maxSlowerPercent);

	return drivers.flatMap((driver) => {
		const validLaps = driver.laps.filter((lap) => lap.lap_ms > 0);
		if (validLaps.length === 0) return [];
		const bestLapMs = Math.min(...validLaps.map((lap) => lap.lap_ms));
		const cutoffMs = threshold === null ? null : bestLapMs * (1 + threshold / 100);
		const allPoints = [...validLaps].sort((a, b) => a.timestamp - b.timestamp);
		const points = allPoints.filter((lap) => cutoffMs === null || lap.lap_ms <= cutoffMs);
		const pacePoints = rollingRacePace(points);

		return [
			{
				driver_id: driver.driver_id,
				driver_name: driver.driver_name,
				best_lap_ms: bestLapMs,
				cutoff_ms: cutoffMs,
				all_points: allPoints,
				points,
				pace_points: pacePoints,
				pace_segments: segmentRacePace(pacePoints),
				current_pace_ms: pacePoints.at(-1)?.pace_ms ?? bestLapMs,
				excluded_count: validLaps.length - points.length
			}
		];
	});
}
