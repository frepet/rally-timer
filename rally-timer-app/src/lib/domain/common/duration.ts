export const SECOND_MS = 1000;
export const MINUTE_MS = 60 * SECOND_MS;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

/** Shown wherever a value is missing. */
export const NO_VALUE = '—';

const twoDigits = (n: number): string => String(n).padStart(2, '0');

/** Lap and stage times as m:ss.cc, truncated to centiseconds. */
export function formatMs(ms: number | null | undefined): string {
	if (ms == null) return NO_VALUE;
	if (ms < 0) return `-${formatMs(-ms)}`;
	const minutes = Math.floor(ms / MINUTE_MS);
	const seconds = Math.floor((ms % MINUTE_MS) / SECOND_MS);
	const centiseconds = Math.floor((ms % SECOND_MS) / 10);
	return `${minutes}:${twoDigits(seconds)}.${twoDigits(centiseconds)}`;
}

/** Time behind someone else, as `+0:01.23`. */
export function formatGap(ms: number | null | undefined): string {
	return ms == null ? NO_VALUE : `+${formatMs(ms)}`;
}

/** Long durations (race and drive times): h:mm:ss from one hour, otherwise as formatMs. */
export function formatDuration(ms: number | null | undefined): string {
	if (ms == null) return NO_VALUE;
	if (ms < 0) return `-${formatDuration(-ms)}`;
	if (ms < HOUR_MS) return formatMs(ms);
	const hours = Math.floor(ms / HOUR_MS);
	const minutes = Math.floor((ms % HOUR_MS) / MINUTE_MS);
	const seconds = Math.floor((ms % MINUTE_MS) / SECOND_MS);
	return `${hours}:${twoDigits(minutes)}:${twoDigits(seconds)}`;
}

/** Whole milliseconds from a seconds form field; never negative. */
export function secondsToMs(seconds: number): number {
	return Math.max(0, Math.round(seconds * SECOND_MS));
}
