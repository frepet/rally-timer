import { MINUTE_MS } from '$lib/domain/common/duration';
import { sum } from '$lib/domain/common/stats';

import type { TrainingLap } from './training';

export type TrainingPacePoint = {
	timestamp: number;
	pace_ms: number;
	sample_count: number;
};

/** Laps averaged in the rolling race pace. */
export const RACE_PACE_WINDOW = 6;
/** A longer pause than this breaks the pace line. */
export const RACE_PACE_MAX_GAP_MS = 3 * MINUTE_MS;

export function rollingRacePace(
	laps: TrainingLap[],
	windowSize = RACE_PACE_WINDOW
): TrainingPacePoint[] {
	const size = Math.max(1, Math.floor(windowSize));
	return laps.map((lap, index) => {
		const window = laps.slice(Math.max(0, index - size + 1), index + 1);
		return {
			timestamp: lap.timestamp,
			pace_ms: Math.round(sum(window.map((entry) => entry.lap_ms)) / window.length),
			sample_count: window.length
		};
	});
}

export function segmentRacePace(
	points: TrainingPacePoint[],
	maxGapMs = RACE_PACE_MAX_GAP_MS
): TrainingPacePoint[][] {
	if (points.length === 0) return [];
	const segments: TrainingPacePoint[][] = [[points[0]]];
	for (const point of points.slice(1)) {
		const current = segments[segments.length - 1];
		if (point.timestamp - current[current.length - 1].timestamp > maxGapMs) {
			segments.push([point]);
		} else {
			current.push(point);
		}
	}
	return segments;
}
