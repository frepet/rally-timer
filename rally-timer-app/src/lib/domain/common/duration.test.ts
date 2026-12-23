import { describe, expect, it } from 'vitest';

import { formatDuration, formatMs, secondsToMs } from './duration';

describe('formatMs', () => {
	it('renders m:ss.cc', () => {
		expect(formatMs(0)).toBe('0:00.00');
		expect(formatMs(1234)).toBe('0:01.23');
		expect(formatMs(61_500)).toBe('1:01.50');
		expect(formatMs(600_000)).toBe('10:00.00');
	});

	it('truncates sub-centisecond, does not round up', () => {
		expect(formatMs(1239)).toBe('0:01.23');
	});

	it('renders null/undefined as a dash', () => {
		expect(formatMs(null)).toBe('—');
		expect(formatMs(undefined)).toBe('—');
	});

	it('puts a single sign in front of negative values', () => {
		expect(formatMs(-290_980)).toBe('-4:50.98');
		expect(formatMs(-50)).toBe('-0:00.05');
	});
});

describe('formatDuration', () => {
	it('formats under an hour like formatMs and from an hour as h:mm:ss', () => {
		expect(formatDuration(null)).toBe('—');
		expect(formatDuration(65_430)).toBe('1:05.43');
		expect(formatDuration(3_600_000)).toBe('1:00:00');
		expect(formatDuration(5 * 3_600_000 + 7 * 60_000 + 9_999)).toBe('5:07:09');
		expect(formatDuration(-3_600_000)).toBe('-1:00:00');
	});
});

describe('secondsToMs', () => {
	it('rounds to whole milliseconds and never goes negative', () => {
		expect(secondsToMs(1.5)).toBe(1500);
		expect(secondsToMs(0.0004)).toBe(0);
		expect(secondsToMs(-3)).toBe(0);
	});
});
