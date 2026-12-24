// Dates and clock times in the local time zone, written the same in every language.

const pad = (n: number, length = 2): string => String(n).padStart(length, '0');

/** `2026-05-09` */
export function formatIsoDate(ms: number): string {
	const date = new Date(ms);
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** `08:05:03.007` */
export function formatClock(ms: number): string {
	const date = new Date(ms);
	const seconds = `${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`;
	return `${pad(date.getHours())}:${pad(date.getMinutes())}:${seconds}`;
}

/** `2026-05-09 08:05:03.007` */
export function formatTimestamp(ms: number): string {
	return `${formatIsoDate(ms)} ${formatClock(ms)}`;
}

/** The value of an `<input type="datetime-local">`. */
export function toDateTimeInput(ms: number): string {
	return `${formatIsoDate(ms)}T${formatClock(ms)}`;
}

/** The time in an `<input type="datetime-local">`, or null when it is not a complete one. */
export function parseDateTimeInput(value: string): number | null {
	const ms = new Date(value).getTime();
	return Number.isFinite(ms) ? ms : null;
}
