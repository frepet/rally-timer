import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { startLiveRefresh } from './liveRefresh';
import { onGatePass } from './serverEvents';

vi.mock('./serverEvents', () => ({ onGatePass: vi.fn() }));

let pass: () => void;
const stopListening = vi.fn();
let finish: () => void;
/** A refresh that lasts until `finish` is called. */
const slowRefresh = () => vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));

beforeEach(() => {
	vi.useFakeTimers();
	vi.clearAllMocks();
	vi.mocked(onGatePass).mockImplementation((handler) => {
		pass = () => handler({} as Parameters<typeof handler>[0]);
		return stopListening;
	});
});
afterEach(() => vi.useRealTimers());

it('refreshes right away, once after a bunch of passes, and at an interval', async () => {
	const refresh = vi.fn(async () => {});
	startLiveRefresh(refresh, 7);
	expect(onGatePass).toHaveBeenCalledWith(expect.any(Function), 7);
	expect(refresh).toHaveBeenCalledTimes(1);
	await vi.advanceTimersByTimeAsync(0);
	pass();
	pass();
	await vi.advanceTimersByTimeAsync(150);
	expect(refresh).toHaveBeenCalledTimes(2);
	await vi.advanceTimersByTimeAsync(10_000);
	expect(refresh).toHaveBeenCalledTimes(3);
});

it('never refreshes twice at the same time, but once more afterwards', async () => {
	const refresh = slowRefresh();
	startLiveRefresh(refresh);
	pass();
	await vi.advanceTimersByTimeAsync(150);
	pass();
	await vi.advanceTimersByTimeAsync(150);
	expect(refresh).toHaveBeenCalledTimes(1);
	finish();
	await vi.advanceTimersByTimeAsync(0);
	expect(refresh).toHaveBeenCalledTimes(2);
});

it('goes on after a failed refresh', async () => {
	vi.spyOn(console, 'warn').mockImplementation(() => {});
	const refresh = vi.fn().mockRejectedValue(new Error('offline'));
	startLiveRefresh(refresh);
	await vi.advanceTimersByTimeAsync(10_000);
	expect(refresh).toHaveBeenCalledTimes(2);
});

it('stops completely, also in the middle of a refresh', async () => {
	const refresh = slowRefresh();
	const stop = startLiveRefresh(refresh);
	pass();
	await vi.advanceTimersByTimeAsync(150);
	stop();
	finish();
	await vi.advanceTimersByTimeAsync(20_000);
	expect(refresh).toHaveBeenCalledTimes(1);
	expect(stopListening).toHaveBeenCalledOnce();
});
