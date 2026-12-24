import { describe, expect, it } from 'vitest';

import {
	formatClock,
	formatIsoDate,
	formatTimestamp,
	parseDateTimeInput,
	toDateTimeInput
} from './dateTime';

const time = new Date(2026, 4, 9, 8, 5, 3, 7).getTime();

describe('dateTime', () => {
	it('writes local dates and times with leading zeros', () => {
		expect(formatIsoDate(time)).toBe('2026-05-09');
		expect(formatClock(time)).toBe('08:05:03.007');
		expect(formatTimestamp(time)).toBe('2026-05-09 08:05:03.007');
	});

	it('goes to an input and back without losing milliseconds', () => {
		expect(parseDateTimeInput(toDateTimeInput(time))).toBe(time);
	});

	it('rejects an incomplete input', () => {
		expect(parseDateTimeInput('')).toBeNull();
	});
});
