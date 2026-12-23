import { describe, expect, it } from 'vitest';

import { rollingRacePace, segmentRacePace } from './racePace';
import type { TrainingLap } from './training';

const lap = (id: number, timestamp: number, lap_ms: number): TrainingLap => ({
	gate_event_id: id,
	timestamp,
	lap_ms,
	rssi: null
});

describe('race pace', () => {
	it('calculates race pace as a six-lap rolling average', () => {
		const pace = rollingRacePace([
			lap(1, 1000, 1000),
			lap(2, 2000, 1100),
			lap(3, 3000, 1200),
			lap(4, 4000, 1300),
			lap(5, 5000, 1400),
			lap(6, 6000, 1500),
			lap(7, 7000, 2200)
		]);

		expect(pace.map((point) => point.pace_ms)).toEqual([1000, 1050, 1100, 1150, 1200, 1250, 1450]);
		expect(pace.map((point) => point.sample_count)).toEqual([1, 2, 3, 4, 5, 6, 6]);
	});

	it('breaks the race pace line after three minutes without a lap', () => {
		const pace = rollingRacePace([
			lap(1, 1000, 1000),
			lap(2, 181_000, 1100),
			lap(3, 361_001, 1200),
			lap(4, 370_000, 1300)
		]);

		expect(segmentRacePace(pace).map((segment) => segment.map((point) => point.timestamp))).toEqual(
			[
				[1000, 181_000],
				[361_001, 370_000]
			]
		);
	});
});
