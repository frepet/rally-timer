export type RelaySetup = {
	gate_id: string | null;
	started_at: number | null;
	closed_at: number | null;
};

/** Race rules lock at the start; the gate can still be swapped (hardware failure). */
export function relayConfigChangeError(
	setup: RelaySetup,
	patch: { cooldown_ms?: number; required_laps?: number; min_change_ms?: number }
): string | null {
	const rulesChanged =
		patch.cooldown_ms !== undefined ||
		patch.required_laps !== undefined ||
		patch.min_change_ms !== undefined;
	if (rulesChanged && setup.started_at !== null) return 'Race rules cannot change after the start';
	return null;
}

export type RelayStartBlocker = 'started' | 'no_gate' | 'no_teams' | 'empty_team';

export function relayStartBlocker(
	setup: RelaySetup,
	teamSizes: number[]
): RelayStartBlocker | null {
	if (setup.started_at !== null) return 'started';
	if (setup.gate_id === null) return 'no_gate';
	if (teamSizes.length === 0) return 'no_teams';
	if (teamSizes.some((n) => n === 0)) return 'empty_team';
	return null;
}

const START_ERRORS: Record<RelayStartBlocker, string> = {
	started: 'The race has already started',
	no_gate: 'Assign a gate before starting',
	no_teams: 'Add at least one team before starting',
	empty_team: 'Every team needs at least one driver'
};

export function relayStartError(setup: RelaySetup, teamSizes: number[]): string | null {
	const blocker = relayStartBlocker(setup, teamSizes);
	return blocker === null ? null : START_ERRORS[blocker];
}

export function relayEndError(setup: RelaySetup): string | null {
	if (setup.started_at === null) return 'The race has not started';
	if (setup.closed_at !== null) return 'The race has already ended';
	return null;
}

export function relayResumeError(setup: RelaySetup): string | null {
	if (setup.closed_at === null) return 'The race has not ended';
	return null;
}

export function relayResetError(setup: RelaySetup): string | null {
	if (setup.started_at === null) return 'The race has not started';
	return null;
}

/** Teams can always be emptied and removed; a team with drivers only before the start. */
export function relayTeamDeleteError(setup: RelaySetup, memberCount: number): string | null {
	if (setup.started_at !== null && memberCount > 0)
		return 'Move the team’s drivers to another team before deleting it';
	return null;
}

/**
 * When an ended race closes: now, or the latest pass if a gate clock runs
 * ahead of the server, so no pass already shown is cut off.
 */
export function relayCloseAt(nowMs: number, latestPassMs: number | null): number {
	return latestPassMs === null ? nowMs : Math.max(nowMs, latestPassMs);
}
