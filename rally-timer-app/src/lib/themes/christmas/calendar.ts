import { DAY_MS } from '$lib/domain/common/duration';

// Calendar helpers for the Christmas theme. All dates are local calendar days.

function dayNumber(year: number, month: number, day: number): number {
	return Math.round(Date.UTC(year, month, day) / DAY_MS);
}

function localDayNumber(date: Date): number {
	return dayNumber(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Day number of the fourth Sunday of Advent: the Sunday on or before 24 December. */
function fourthAdvent(year: number): number {
	const eve = new Date(Date.UTC(year, 11, 24));
	return dayNumber(year, 11, 24 - eve.getUTCDay());
}

/**
 * How many advent candles are lit on `date` (0–4). Candles stay fully lit
 * from the fourth advent through Tjugondag Knut (13 January), when Swedish
 * Christmas is danced out.
 */
export function adventCandlesLit(date: Date): number {
	const today = localDayNumber(date);
	const year = date.getFullYear();
	if (date.getMonth() === 0) return today <= dayNumber(year, 0, 13) ? 4 : 0;
	const first = fourthAdvent(year) - 21;
	if (today < first) return 0;
	return Math.min(4, Math.floor((today - first) / 7) + 1);
}

/** Whole days left until Christmas Eve (julafton); 0 on the day, null once it has passed. */
export function daysUntilChristmasEve(date: Date): number | null {
	const left = dayNumber(date.getFullYear(), 11, 24) - localDayNumber(date);
	return left >= 0 ? left : null;
}
