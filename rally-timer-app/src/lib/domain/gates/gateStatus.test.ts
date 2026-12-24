import { describe, expect, it } from 'vitest';

import { GATE_ONLINE_WINDOW_MS, gateLabel, isGateOnline } from './gateStatus';

describe('isGateOnline', () => {
	it('is online until the window has passed since it was last seen', () => {
		const now = 1_000_000;
		expect(isGateOnline({ last_seen: now }, now)).toBe(true);
		expect(isGateOnline({ last_seen: now - GATE_ONLINE_WINDOW_MS + 1 }, now)).toBe(true);
		expect(isGateOnline({ last_seen: now - GATE_ONLINE_WINDOW_MS }, now)).toBe(false);
	});
});

describe('gateLabel', () => {
	it('falls back to a shortened id', () => {
		const id = '12345678-aaaa-bbbb-cccc-ddddeeeeffff';
		expect(gateLabel({ id, name: 'Finish' })).toBe('Finish');
		expect(gateLabel({ id, name: null })).toBe('12345678');
	});
});
