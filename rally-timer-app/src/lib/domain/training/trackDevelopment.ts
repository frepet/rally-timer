import { MINUTE_MS } from '$lib/domain/common/duration';
import { sum } from '$lib/domain/common/stats';

import type { TrainingLap } from './training';

export type TrackDevelopmentInterval = {
	start_timestamp: number;
	end_timestamp: number;
	average_lap_ms: number | null;
	sample_count: number;
	intensity: number | null;
};

export const TRACK_DEVELOPMENT_INTERVAL_MS = 15 * MINUTE_MS;
/** Laps averaged per interval: the fastest ones tell how quick the track was. */
export const TRACK_DEVELOPMENT_FASTEST_LAPS = 5;
/** Shown when every interval was equally fast. */
const NEUTRAL_INTENSITY = 0.5;

export type TrackDevelopmentOptions = {
	startTimestamp?: number;
	endTimestamp?: number;
};

function intervalStart(timestamp: number): number {
	return Math.floor(timestamp / TRACK_DEVELOPMENT_INTERVAL_MS) * TRACK_DEVELOPMENT_INTERVAL_MS;
}

/**
 * How the track speed develops: the average of the fastest laps in each
 * interval, with an intensity from 0 (fastest interval) to 1 (slowest).
 * Defaults to the range the laps cover.
 */
export function buildTrackDevelopment(
	laps: TrainingLap[],
	options: TrackDevelopmentOptions = {}
): TrackDevelopmentInterval[] {
	const { startTimestamp, endTimestamp } = options;
	if (laps.length === 0 && (startTimestamp === undefined || endTimestamp === undefined)) return [];

	const timestamps = laps.map((lap) => lap.timestamp);
	const firstStart = startTimestamp ?? intervalStart(Math.min(...timestamps));
	const lastStart =
		endTimestamp === undefined
			? intervalStart(Math.max(...timestamps))
			: endTimestamp - TRACK_DEVELOPMENT_INTERVAL_MS;
	const lapsByInterval = Map.groupBy(laps, (lap) => intervalStart(lap.timestamp));

	const intervals: Omit<TrackDevelopmentInterval, 'intensity'>[] = [];
	for (let start = firstStart; start <= lastStart; start += TRACK_DEVELOPMENT_INTERVAL_MS) {
		const fastest = (lapsByInterval.get(start) ?? [])
			.map((lap) => lap.lap_ms)
			.sort((a, b) => a - b)
			.slice(0, TRACK_DEVELOPMENT_FASTEST_LAPS);
		intervals.push({
			start_timestamp: start,
			end_timestamp: start + TRACK_DEVELOPMENT_INTERVAL_MS,
			average_lap_ms: fastest.length ? Math.round(sum(fastest) / fastest.length) : null,
			sample_count: fastest.length
		});
	}

	const averages = intervals.flatMap((interval) => interval.average_lap_ms ?? []);
	const fastestAverage = Math.min(...averages);
	const range = Math.max(...averages) - fastestAverage;
	const intensityOf = (average: number): number =>
		range === 0 ? NEUTRAL_INTENSITY : (average - fastestAverage) / range;
	return intervals.map((interval) => ({
		...interval,
		intensity: interval.average_lap_ms === null ? null : intensityOf(interval.average_lap_ms)
	}));
}
