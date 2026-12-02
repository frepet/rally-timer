import { describe, expect, it } from 'vitest';

import { adventCandlesLit, daysUntilChristmasEve } from './christmas';

const d = (y: number, m: number, day: number): Date => new Date(y, m - 1, day, 12);

describe('adventCandlesLit', () => {
	it('is dark before the first advent', () => {
		expect(adventCandlesLit(d(2026, 11, 28))).toBe(0);
		expect(adventCandlesLit(d(2026, 6, 1))).toBe(0);
	});

	it('lights one candle per advent Sunday (2026: 29 Nov, 6, 13, 20 Dec)', () => {
		expect(adventCandlesLit(d(2026, 11, 29))).toBe(1);
		expect(adventCandlesLit(d(2026, 12, 2))).toBe(1);
		expect(adventCandlesLit(d(2026, 12, 6))).toBe(2);
		expect(adventCandlesLit(d(2026, 12, 13))).toBe(3);
		expect(adventCandlesLit(d(2026, 12, 19))).toBe(3);
		expect(adventCandlesLit(d(2026, 12, 20))).toBe(4);
		expect(adventCandlesLit(d(2026, 12, 31))).toBe(4);
	});

	it('treats a Sunday Christmas Eve as the fourth advent (2023)', () => {
		expect(adventCandlesLit(d(2023, 12, 2))).toBe(0);
		expect(adventCandlesLit(d(2023, 12, 3))).toBe(1);
		expect(adventCandlesLit(d(2023, 12, 23))).toBe(3);
		expect(adventCandlesLit(d(2023, 12, 24))).toBe(4);
	});

	it('keeps all candles lit until Tjugondag Knut', () => {
		expect(adventCandlesLit(d(2027, 1, 13))).toBe(4);
		expect(adventCandlesLit(d(2027, 1, 14))).toBe(0);
	});
});

describe('daysUntilChristmasEve', () => {
	it('counts down to 24 December', () => {
		expect(daysUntilChristmasEve(d(2026, 12, 2))).toBe(22);
		expect(daysUntilChristmasEve(d(2026, 12, 23))).toBe(1);
		expect(daysUntilChristmasEve(d(2026, 12, 24))).toBe(0);
	});

	it('is null after Christmas Eve', () => {
		expect(daysUntilChristmasEve(d(2026, 12, 25))).toBeNull();
	});
});
