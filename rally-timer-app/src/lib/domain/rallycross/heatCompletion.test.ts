import { describe, expect, it } from 'vitest';

import type { HeatEntry } from './heat';
import { heatCompletedAt } from './heatCompletion';

const NO_COOLDOWN = 0;

function entry(tag: string, passes: number[], dnf = false): HeatEntry {
	return {
		driver_id: tag.charCodeAt(0),
		driver_name: tag,
		class_id: 1,
		class_name: 'A',
		tag,
		ts_ms: 100,
		dnf,
		dnf_time_ms: null,
		passes,
		manual_position: null
	};
}

describe('heatCompletedAt', () => {
	it('waits for every racing driver to finish the required laps', () => {
		expect(heatCompletedAt([entry('a', [200]), entry('b', [])], 1, NO_COOLDOWN)).toBeNull();
		expect(heatCompletedAt([entry('a', [200]), entry('b', [300])], 1, NO_COOLDOWN)).toBe(300);
	});

	it('does not wait for drivers who are out', () => {
		expect(heatCompletedAt([entry('a', [200]), entry('b', [], true)], 1, NO_COOLDOWN)).toBe(200);
	});

	it('is not complete when nobody is racing', () => {
		expect(heatCompletedAt([], 1, NO_COOLDOWN)).toBeNull();
		expect(heatCompletedAt([entry('a', [200], true)], 1, NO_COOLDOWN)).toBeNull();
	});

	it('lets lapped drivers finish at their next pass after the leader', () => {
		const leader = entry('a', [200, 300, 400]); // 3/3 laps: the flag falls at 400
		expect(heatCompletedAt([leader, entry('b', [250])], 3, NO_COOLDOWN)).toBeNull();
		expect(heatCompletedAt([leader, entry('b', [250, 450])], 3, NO_COOLDOWN)).toBe(450);
	});

	it('uses the completing pass, not later ones', () => {
		const entries = [entry('a', [200, 900]), entry('b', [300])];
		expect(heatCompletedAt(entries, 1, NO_COOLDOWN)).toBe(300);
	});
});
