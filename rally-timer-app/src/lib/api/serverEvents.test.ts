import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { onGatePass, onStageFlow } from './serverEvents';

class FakeEventSource {
	static readonly CLOSED = 2;
	static all: FakeEventSource[] = [];
	readyState = 1;
	onopen?: () => void;
	onmessage?: (event: { data: string }) => void;
	onerror?: () => void;
	constructor(readonly url: string) {
		FakeEventSource.all.push(this);
	}
	close(): void {
		this.readyState = FakeEventSource.CLOSED;
	}
}

beforeEach(() => {
	FakeEventSource.all = [];
	vi.useFakeTimers();
	vi.stubGlobal('EventSource', FakeEventSource);
});
afterEach(() => {
	vi.useRealTimers();
	vi.unstubAllGlobals();
});

it('delivers parsed messages from the stream of the event', () => {
	const handler = vi.fn();
	onGatePass(handler, 4);
	const [source] = FakeEventSource.all;
	expect(source.url).toBe('/api/gate-events/stream?event_id=4');
	source.onmessage?.({ data: '{"tag":"A"}' });
	expect(handler).toHaveBeenCalledWith({ tag: 'A' });
});

it('reconnects only when the browser has given up', () => {
	const onopen = vi.fn();
	onStageFlow(9, { onmessage: vi.fn(), onopen });
	const [first] = FakeEventSource.all;
	first.onerror?.();
	vi.runAllTimers();
	expect(FakeEventSource.all).toHaveLength(1);

	first.close();
	first.onerror?.();
	vi.runAllTimers();
	expect(FakeEventSource.all).toHaveLength(2);
	FakeEventSource.all[1].onopen?.();
	expect(onopen).toHaveBeenCalledTimes(1);
});

it('stays closed after unsubscribing', () => {
	const stop = onGatePass(vi.fn());
	const [source] = FakeEventSource.all;
	source.close();
	source.onerror?.();
	stop();
	vi.runAllTimers();
	expect(FakeEventSource.all).toHaveLength(1);
});
