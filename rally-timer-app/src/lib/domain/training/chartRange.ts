import { SECOND_MS } from '$lib/domain/common/duration';

/** From `min` to `max`, on either axis. */
export type ChartRange = { min: number; max: number };
export type ChartBounds = { time: ChartRange; lap: ChartRange };

/** Air above and below the points, as a share of the lap times' own range. */
const LAP_PADDING = 0.08;
/** When all laps are equally long: a share of the lap time, but at least a second. */
const SINGLE_LAP_PADDING = 0.05;
const MIN_SINGLE_LAP_PADDING_MS = SECOND_MS;
/** Zoomed ranges come back from the chart with rounding errors. */
const ZOOM_TOLERANCE_MS = 1;

function lapRange(lapTimes: number[]): ChartRange {
	const min = Math.min(...lapTimes);
	const max = Math.max(...lapTimes);
	const padding =
		min === max
			? Math.max(MIN_SINGLE_LAP_PADDING_MS, min * SINGLE_LAP_PADDING)
			: (max - min) * LAP_PADDING;
	return { min: Math.max(0, min - padding), max: max + padding };
}

/** The area the lap time chart shows before zooming; null without laps. */
export function chartBounds(
	points: { lap_ms: number }[],
	intervals: { start_timestamp: number; end_timestamp: number }[]
): ChartBounds | null {
	if (points.length === 0 || intervals.length === 0) return null;
	return {
		time: { min: intervals[0].start_timestamp, max: intervals[intervals.length - 1].end_timestamp },
		lap: lapRange(points.map((point) => point.lap_ms))
	};
}

export function isZoomedIn(view: ChartRange, full: ChartRange): boolean {
	return view.min > full.min + ZOOM_TOLERANCE_MS || view.max < full.max - ZOOM_TOLERANCE_MS;
}
