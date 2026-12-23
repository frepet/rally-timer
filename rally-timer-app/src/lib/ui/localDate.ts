import { languageTag } from '$lib/stores/locale.svelte';

/** `9 May 2026`, in the current language. */
export function localDate(ms: number): string {
	return new Date(ms).toLocaleDateString(languageTag(), {
		year: 'numeric',
		month: 'short',
		day: 'numeric'
	});
}

/** `08:05`, or `08:05:03` with seconds. */
export function localClock(ms: number, { seconds = false } = {}): string {
	return new Date(ms).toLocaleTimeString(languageTag(), {
		hour: '2-digit',
		minute: '2-digit',
		second: seconds ? '2-digit' : undefined,
		hour12: false
	});
}

export function localDateTime(ms: number): string {
	return `${localDate(ms)} ${localClock(ms)}`;
}

/** `08:05:03.42` */
export function preciseClock(ms: number): string {
	return new Date(ms).toLocaleTimeString(languageTag(), {
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
		fractionalSecondDigits: 2,
		hour12: false
	});
}
