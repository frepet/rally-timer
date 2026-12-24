import { HOUR_MS, MINUTE_MS, SECOND_MS } from '$lib/domain/common/duration';
import { t } from '$lib/stores/locale.svelte';

const JUST_NOW_MS = 10 * SECOND_MS;

/** How long ago something was, in its largest whole unit: `5m ago`. */
export function timeAgo(ms: number, nowMs = Date.now()): string {
	const age = nowMs - ms;
	if (age < JUST_NOW_MS) return t.justNow;
	if (age < MINUTE_MS) return t.ago(`${Math.floor(age / SECOND_MS)}s`);
	if (age < HOUR_MS) return t.ago(`${Math.floor(age / MINUTE_MS)}m`);
	return t.ago(`${Math.floor(age / HOUR_MS)}h`);
}
