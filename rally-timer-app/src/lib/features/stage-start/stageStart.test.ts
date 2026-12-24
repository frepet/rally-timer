import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { api } from '$lib/api/apiClient';
import { onStageFlow } from '$lib/api/serverEvents';
import type { StageSchedule } from '$lib/contracts/rally';

import { StageStart } from './stageStart.svelte';

vi.mock('$lib/api/apiClient', () => ({ api: { get: vi.fn(), post: vi.fn() } }));
vi.mock('$lib/api/serverEvents', () => ({ onStageFlow: vi.fn() }));
vi.mock('$lib/features/gates/gateActions', () => ({ fetchGates: vi.fn(async () => []) }));

const NOW_MS = 1_000_000;
const alice = { driver_id: 1, name: 'Alice', class_id: 1, class_name: 'A' };

let answer: StageSchedule;
let flow: Parameters<typeof onStageFlow>[1];
let start: StageStart;
let disconnect: () => void = () => {};
const closeStream = vi.fn();

function schedule(startMs: number, server_now_ms = Date.now()): StageSchedule {
	return { server_now_ms, scheduled: [{ ...alice, ts_ms: startMs }], remaining: [] };
}

/** Connects and waits for the first schedule. */
async function connect(): Promise<void> {
	disconnect = start.connect();
	await vi.advanceTimersByTimeAsync(0);
}

beforeEach(() => {
	vi.useFakeTimers({ now: NOW_MS });
	vi.clearAllMocks();
	vi.mocked(api.get).mockImplementation(async () => answer);
	vi.mocked(onStageFlow).mockImplementation((_stageId, handlers) => {
		flow = handlers;
		return closeStream;
	});
	answer = schedule(NOW_MS + 60_000);
	start = new StageStart(7);
});
afterEach(() => {
	disconnect();
	vi.useRealTimers();
});

it('has no schedule until it is loaded, also without the stream', async () => {
	expect(start.schedule).toBeNull();
	await connect();
	expect(start.sequence.upcoming[0].name).toBe('Alice');
});

it('loads again when starts are scheduled, and now and then in case the stream is down', async () => {
	await connect();
	answer = schedule(NOW_MS + 70_000);
	flow.onmessage({ stage_id: 7, action: 'start' });
	await vi.advanceTimersByTimeAsync(0);
	expect(start.sequence.upcoming[0].ts_ms).toBe(NOW_MS + 70_000);
	answer = schedule(NOW_MS + 80_000);
	await vi.advanceTimersByTimeAsync(5_000);
	expect(start.sequence.upcoming[0].ts_ms).toBe(NOW_MS + 80_000);
});

it("follows the server's clock, but leaves the countdown alone while nothing has changed", async () => {
	const rearm = vi.spyOn(start.announcer, 'rearm');
	answer = schedule(NOW_MS + 60_000, NOW_MS + 30_000);
	await connect();
	expect(start.nowMs).toBe(NOW_MS + 30_000);
	expect(rearm).toHaveBeenCalledTimes(1);

	answer = schedule(NOW_MS + 60_000, NOW_MS + 35_100);
	await vi.advanceTimersByTimeAsync(5_000);
	expect(start.nowMs).toBe(NOW_MS + 35_000);
	expect(rearm).toHaveBeenCalledTimes(1);

	answer = schedule(NOW_MS + 60_000, NOW_MS + 40_000);
	flow.onopen?.();
	await vi.advanceTimersByTimeAsync(0);
	expect(start.nowMs).toBe(NOW_MS + 40_000);
	expect(rearm).toHaveBeenCalledTimes(2);
});

it('keeps the latest schedule when changes follow each other quickly', async () => {
	await connect();
	const answers: ((schedule: StageSchedule) => void)[] = [];
	vi.mocked(api.get).mockImplementation(() => new Promise((resolve) => answers.push(resolve)));
	flow.onmessage({ stage_id: 7, action: 'start' });
	flow.onmessage({ stage_id: 7, action: 'stop' });
	expect(answers).toHaveLength(1);
	answers[0](schedule(NOW_MS + 70_000));
	await vi.advanceTimersByTimeAsync(0);
	answers[1]({ ...schedule(0), scheduled: [], remaining: [alice] });
	await vi.advanceTimersByTimeAsync(0);
	expect(start.sequence.upcoming).toEqual([]);
});

it('stops loading once disconnected', async () => {
	await connect();
	disconnect();
	vi.mocked(api.get).mockClear();
	await vi.advanceTimersByTimeAsync(20_000);
	expect(api.get).not.toHaveBeenCalled();
	expect(closeStream).toHaveBeenCalledOnce();
});

it('gives the countdown its beeps back when stopping fails', async () => {
	await connect();
	const rearm = vi.spyOn(start.announcer, 'rearm');
	vi.mocked(api.post).mockResolvedValueOnce(undefined);
	await start.stop();
	expect(rearm).not.toHaveBeenCalled();
	vi.mocked(api.post).mockRejectedValueOnce(new Error('offline'));
	await expect(start.stop()).rejects.toThrow('offline');
	expect(rearm).toHaveBeenCalledOnce();
});
