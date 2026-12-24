import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { scheduleTone } from './beep';
import { runCountdown, scheduleCountdown } from './startCountdown';
import { COUNTDOWN_TONE, GO_TONE } from './tones';

const cancel = vi.hoisted(() => vi.fn());
vi.mock('./beep', () => ({
	primeAudio: vi.fn(async () => {}),
	scheduleTone: vi.fn(() => cancel)
}));

beforeEach(() => {
	vi.useFakeTimers();
	vi.clearAllMocks();
});
afterEach(() => void vi.useRealTimers());

describe('scheduleCountdown', () => {
	it('beeps for each of the last five seconds and then for the start', () => {
		scheduleCountdown(8);
		expect(vi.mocked(scheduleTone).mock.calls).toEqual([
			...[3, 4, 5, 6, 7].map((delay) => [COUNTDOWN_TONE, delay]),
			[GO_TONE, 8]
		]);
	});

	it('leaves out what has already passed', () => {
		scheduleCountdown(1.5);
		expect(vi.mocked(scheduleTone).mock.calls).toEqual([
			[COUNTDOWN_TONE, 0.5],
			[GO_TONE, 1.5]
		]);
		vi.clearAllMocks();
		scheduleCountdown(0);
		expect(scheduleTone).not.toHaveBeenCalled();
	});

	it('can be silenced', () => {
		scheduleCountdown(5)();
		expect(cancel).toHaveBeenCalledTimes(6);
	});
});

it('runCountdown reports every second and resolves at the start', async () => {
	const seconds: (number | null)[] = [];
	const done = runCountdown((left) => seconds.push(left));
	await vi.advanceTimersByTimeAsync(4999);
	expect(seconds).toEqual([5, 4, 3, 2, 1]);
	await vi.advanceTimersByTimeAsync(1);
	await done;
	expect(seconds.at(-1)).toBeNull();
});
