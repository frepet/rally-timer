// Browser-only: the 5-4-3-2-1-GO signal shared by every kind of start.

import { SECOND_MS } from '$lib/domain/common/duration';

import { primeAudio, scheduleTone } from './beep';
import { COUNTDOWN_TONE, GO_TONE } from './tones';

export const COUNTDOWN_SECONDS = 5;

/**
 * Schedules a beep for each of the last seconds and one for the start itself.
 * Seconds that have already passed are left out. Returns a function that
 * silences whatever has not been played.
 */
export function scheduleCountdown(secondsToGo: number): () => void {
	const cancels: (() => void)[] = [];
	for (let second = COUNTDOWN_SECONDS; second >= 1; second--)
		if (secondsToGo >= second) cancels.push(scheduleTone(COUNTDOWN_TONE, secondsToGo - second));
	if (secondsToGo > 0) cancels.push(scheduleTone(GO_TONE, secondsToGo));
	return () => cancels.forEach((cancel) => cancel());
}

/**
 * Counts down with sound and resolves at the start. `onsecond` gets the number
 * of seconds left, and null at the start. Call it from a user gesture.
 */
export async function runCountdown(onsecond: (left: number | null) => void): Promise<void> {
	await primeAudio();
	scheduleCountdown(COUNTDOWN_SECONDS);
	for (let left = COUNTDOWN_SECONDS; left >= 1; left--) {
		onsecond(left);
		await new Promise((resolve) => setTimeout(resolve, SECOND_MS));
	}
	onsecond(null);
}
