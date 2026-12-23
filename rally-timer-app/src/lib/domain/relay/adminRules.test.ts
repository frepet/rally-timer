import { describe, expect, it } from 'vitest';

import {
	relayCloseAt,
	relayConfigChangeError,
	relayEndError,
	relayResetError,
	relayResumeError,
	relayStartBlocker,
	relayStartError,
	relayTeamDeleteError
} from './adminRules';

describe('race administration rules', () => {
	const fresh = { gate_id: 'g', started_at: null, closed_at: null };
	const running = { gate_id: 'g', started_at: 1, closed_at: null };
	const ended = { gate_id: 'g', started_at: 1, closed_at: 2 };

	it('locks the rules at the start but never the gate', () => {
		expect(relayConfigChangeError(fresh, { min_change_ms: 1, required_laps: 2 })).toBeNull();
		for (const patch of [{ cooldown_ms: 1 }, { required_laps: 1 }, { min_change_ms: 1 }])
			expect(relayConfigChangeError(running, patch)).not.toBeNull();
		expect(relayConfigChangeError(running, {})).toBeNull();
		expect(relayConfigChangeError(ended, {})).toBeNull();
	});

	it('requires a gate and non-empty teams to start, once', () => {
		expect(relayStartError(fresh, [2, 1])).toBeNull();
		expect(relayStartError({ ...fresh, gate_id: null }, [2])).toMatch(/gate/);
		expect(relayStartError(fresh, [])).toMatch(/team/);
		expect(relayStartError(fresh, [2, 0])).toMatch(/driver/);
		expect(relayStartError(running, [2])).toMatch(/already/);
		expect(relayStartBlocker(fresh, [1])).toBeNull();
		expect(relayStartBlocker({ ...fresh, gate_id: null }, [])).toBe('no_gate');
		expect(relayStartBlocker(fresh, [])).toBe('no_teams');
		expect(relayStartBlocker(fresh, [0])).toBe('empty_team');
		expect(relayStartBlocker(running, [])).toBe('started');
	});

	it('ends, resumes and resets only from the right state', () => {
		expect(relayEndError(fresh)).not.toBeNull();
		expect(relayEndError(running)).toBeNull();
		expect(relayEndError(ended)).not.toBeNull();
		expect(relayResumeError(running)).not.toBeNull();
		expect(relayResumeError(ended)).toBeNull();
		expect(relayResetError(fresh)).not.toBeNull();
		expect(relayResetError(running)).toBeNull();
		expect(relayResetError(ended)).toBeNull();
	});

	it('deletes a team with drivers only before the start', () => {
		expect(relayTeamDeleteError(fresh, 3)).toBeNull();
		expect(relayTeamDeleteError(running, 0)).toBeNull();
		expect(relayTeamDeleteError(running, 1)).not.toBeNull();
	});

	it('closes at the later of now and the latest pass', () => {
		expect(relayCloseAt(100, null)).toBe(100);
		expect(relayCloseAt(100, 90)).toBe(100);
		expect(relayCloseAt(100, 120)).toBe(120);
	});
});
