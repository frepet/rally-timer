import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { eventStream } from './eventStream';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function open() {
	let send: (message: unknown) => void = () => {};
	const unsubscribe = vi.fn();
	const response = eventStream((given) => {
		send = given;
		return unsubscribe;
	});
	const reader = response.body!.getReader();
	const read = async (): Promise<string> => new TextDecoder().decode((await reader.read()).value);
	return { response, reader, read, unsubscribe, send: (message: unknown) => send(message) };
}

it('sends every message as one event', async () => {
	const { response, read, send } = open();
	expect(response.headers.get('content-type')).toBe('text/event-stream');
	expect(await read()).toBe(': connected\n\n');
	send({ tag: 'AA' });
	expect(await read()).toBe('data: {"tag":"AA"}\n\n');
});

it('keeps an idle stream open', async () => {
	const { read } = open();
	await read();
	vi.advanceTimersByTime(15_000);
	expect(await read()).toBe(': ping\n\n');
});

it('unsubscribes and stops pinging when the client leaves', async () => {
	const { reader, unsubscribe } = open();
	await reader.cancel();
	expect(unsubscribe).toHaveBeenCalledOnce();
	expect(vi.getTimerCount()).toBe(0);
});
