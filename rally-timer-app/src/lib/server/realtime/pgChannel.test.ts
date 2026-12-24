import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { sql } from '$lib/server/db';

import { pgChannel } from './pgChannel';

vi.mock('$lib/server/db', () => ({ sql: { listen: vi.fn(), notify: vi.fn() } }));
vi.mock('$lib/server/log', () => ({ log: { warn: vi.fn(), error: vi.fn() } }));

let deliver: (payload: string) => void;

beforeEach(() => {
	vi.useFakeTimers();
	vi.clearAllMocks();
	vi.mocked(sql.listen).mockImplementation(((_name: string, handler: typeof deliver) => {
		deliver = handler;
		return Promise.resolve();
	}) as unknown as typeof sql.listen);
});
afterEach(() => vi.useRealTimers());

it('listens once, whatever the number of listeners, and delivers to all of them', () => {
	const channel = pgChannel<{ n: number }>('test');
	expect(sql.listen).not.toHaveBeenCalled();
	const first = vi.fn();
	const second = vi.fn();
	channel.subscribe(first);
	const unsubscribe = channel.subscribe(second);
	expect(sql.listen).toHaveBeenCalledOnce();

	deliver('{"n":1}');
	unsubscribe();
	deliver('{"n":2}');
	expect(first.mock.calls).toEqual([[{ n: 1 }], [{ n: 2 }]]);
	expect(second.mock.calls).toEqual([[{ n: 1 }]]);
});

it('drops a listener that fails, and messages that are not JSON', () => {
	const channel = pgChannel('test');
	const failing = vi.fn(() => {
		throw new Error('gone');
	});
	const working = vi.fn();
	channel.subscribe(failing);
	channel.subscribe(working);
	deliver('not json');
	deliver('1');
	deliver('2');
	expect(failing).toHaveBeenCalledOnce();
	expect(working).toHaveBeenCalledTimes(2);
});

it('tries again, less and less often, when it can not listen', async () => {
	vi.mocked(sql.listen).mockRejectedValue(new Error('no database'));
	pgChannel('test').subscribe(vi.fn());
	await vi.advanceTimersByTimeAsync(1000);
	expect(sql.listen).toHaveBeenCalledTimes(2);
	await vi.advanceTimersByTimeAsync(1999);
	expect(sql.listen).toHaveBeenCalledTimes(2);
	await vi.advanceTimersByTimeAsync(1);
	expect(sql.listen).toHaveBeenCalledTimes(3);
});

it('sends messages as JSON', async () => {
	await pgChannel<{ n: number }>('test').send({ n: 1 });
	expect(sql.notify).toHaveBeenCalledWith('test', '{"n":1}');
});
