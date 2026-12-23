import { describe, expect, it } from 'vitest';

import { chartBounds, isZoomedIn } from './chartRange';

const intervals = [
	{ start_timestamp: 0, end_timestamp: 100 },
	{ start_timestamp: 100, end_timestamp: 200 }
];

describe('chartBounds', () => {
	it('covers every interval, with air around the lap times', () => {
		expect(chartBounds([{ lap_ms: 10_000 }, { lap_ms: 20_000 }], intervals)).toEqual({
			time: { min: 0, max: 200 },
			lap: { min: 9_200, max: 20_800 }
		});
	});

	it('leaves room around laps of the same length', () => {
		expect(chartBounds([{ lap_ms: 10_000 }], intervals)?.lap).toEqual({ min: 9_000, max: 11_000 });
		expect(chartBounds([{ lap_ms: 100_000 }], intervals)?.lap).toEqual({
			min: 95_000,
			max: 105_000
		});
	});

	it('never goes below zero, and is null without laps', () => {
		expect(chartBounds([{ lap_ms: 500 }], intervals)?.lap.min).toBe(0);
		expect(chartBounds([], intervals)).toBeNull();
	});
});

it('isZoomedIn ignores rounding errors', () => {
	const full = { min: 0, max: 100 };
	expect(isZoomedIn({ min: 0.5, max: 99.5 }, full)).toBe(false);
	expect(isZoomedIn({ min: 10, max: 100 }, full)).toBe(true);
	expect(isZoomedIn({ min: 0, max: 90 }, full)).toBe(true);
});
