import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { startPolling } from './polling';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it('refreshes at once and then at the interval until stopped', () => {
	const refresh = vi.fn(async () => {});
	const stop = startPolling(refresh, 100);
	expect(refresh).toHaveBeenCalledTimes(1);
	vi.advanceTimersByTime(250);
	expect(refresh).toHaveBeenCalledTimes(3);
	stop();
	vi.advanceTimersByTime(500);
	expect(refresh).toHaveBeenCalledTimes(3);
});

it('keeps polling after a failure', async () => {
	const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
	const refresh = vi.fn(async () => {
		throw new Error('offline');
	});
	const stop = startPolling(refresh, 100);
	await vi.advanceTimersByTimeAsync(100);
	expect(refresh).toHaveBeenCalledTimes(2);
	expect(warn).toHaveBeenCalled();
	stop();
	warn.mockRestore();
});
