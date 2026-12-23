import { describe, expect, it } from 'vitest';

import { buildTrackDevelopment } from './trackDevelopment';
import type { TrainingLap } from './training';

const lap = (id: number, timestamp: number, lap_ms: number): TrainingLap => ({
	gate_event_id: id,
	timestamp,
	lap_ms,
	rssi: null
});

describe('buildTrackDevelopment', () => {
	it('averages the five fastest laps in each 15-minute interval', () => {
		const interval = 15 * 60_000;
		const laps = [
			lap(1, 1000, 1000),
			lap(2, 2000, 1100),
			lap(3, 3000, 1200),
			lap(4, 4000, 1300),
			lap(5, 5000, 1400),
			lap(6, 6000, 5000),
			lap(7, interval + 1000, 1500),
			lap(8, interval * 2 + 1000, 2000)
		];

		const development = buildTrackDevelopment(laps);
		expect(development.map((entry) => entry.average_lap_ms)).toEqual([1200, 1500, 2000]);
		expect(development.map((entry) => entry.sample_count)).toEqual([5, 1, 1]);
		expect(development.map((entry) => entry.intensity)).toEqual([0, 0.375, 1]);
	});

	it('keeps empty 15-minute intervals in the track development timeline', () => {
		const interval = 15 * 60_000;
		const laps = [lap(1, 1000, 1000), lap(2, interval * 2 + 1000, 1100)];

		const development = buildTrackDevelopment(laps);
		expect(development.map((entry) => entry.average_lap_ms)).toEqual([1000, null, 1100]);
		expect(development[1].intensity).toBeNull();
	});

	it('aligns a driver heatmap to a shared track-development range', () => {
		const interval = 15 * 60_000;
		const laps = [lap(1, interval + 1000, 1000)];

		const development = buildTrackDevelopment(laps, {
			startTimestamp: 0,
			endTimestamp: interval * 3
		});
		expect(development.map((entry) => entry.average_lap_ms)).toEqual([null, 1000, null]);
	});
});
