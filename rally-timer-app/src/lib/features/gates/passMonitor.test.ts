import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { onGatePass } from '$lib/api/serverEvents';
import { playTone } from '$lib/audio/beep';
import type { GatePassMessage } from '$lib/contracts/gates';

import { PassMonitor } from './passMonitor.svelte';

vi.mock('$lib/audio/beep', () => ({ playTone: vi.fn() }));
vi.mock('$lib/api/serverEvents', () => ({ onGatePass: vi.fn() }));

let pass: (message: GatePassMessage) => void;
let monitor: PassMonitor;
const message = (gate_id: string, timestamp_ms = 0): GatePassMessage => ({
	event_id: null,
	gate_id,
	tag: 'AA',
	rssi: -50,
	timestamp_ms
});

beforeEach(() => {
	vi.useFakeTimers();
	vi.clearAllMocks();
	vi.mocked(onGatePass).mockImplementation((handler) => {
		pass = handler;
		return () => {};
	});
	monitor = new PassMonitor();
	monitor.connect();
});
afterEach(() => vi.useRealTimers());

it('beeps, and marks the gate as passing for a moment', () => {
	pass(message('finish'));
	expect(playTone).toHaveBeenCalledOnce();
	expect(monitor.passingIds.has('finish')).toBe(true);
	vi.advanceTimersByTime(2000);
	expect(monitor.passingIds.has('finish')).toBe(false);
});

it('keeps the latest passes', () => {
	for (let i = 0; i <= PassMonitor.MAX_PASSES; i++) pass(message('finish', i));
	expect(monitor.passes).toHaveLength(PassMonitor.MAX_PASSES);
	expect(monitor.passes.at(0)?.timestamp_ms).toBe(1);
	expect(monitor.passes.at(-1)?.timestamp_ms).toBe(PassMonitor.MAX_PASSES);
});
