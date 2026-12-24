import { flagTime } from '$lib/domain/common/chequeredFlag';

import type {
	RelayPass,
	RelayRace,
	RelayRules,
	RelayStanding,
	RelayStatus,
	RelayTeamInput
} from './race';
import { rankTeams, teamStanding } from './standings';
import { teamTimeline } from './timeline';

export function relayStatus(
	rules: Pick<RelayRules, 'started_at' | 'closed_at'> | null,
	standings: Pick<RelayStanding, 'finished'>[]
): RelayStatus {
	if (rules === null) return 'not_started';
	if (rules.closed_at !== null) return 'closed';
	if (standings.length > 0 && standings.every((s) => s.finished)) return 'finished';
	return 'running';
}

/** Rules under which no pass counts. */
const NOT_STARTED_RULES: RelayRules = {
	started_at: Number.POSITIVE_INFINITY,
	closed_at: null,
	required_laps: 1,
	cooldown_ms: 0,
	min_change_ms: 0
};

/**
 * Full race result. Pass `rules = null` for a race that has not started: every
 * team is listed with empty statistics.
 */
export function buildRelayRace(
	teams: RelayTeamInput[],
	passes: RelayPass[],
	rules: RelayRules | null
): RelayRace {
	const effective = rules ?? NOT_STARTED_RULES;
	const timelines = teams.map((team) => teamTimeline(team, passes, effective));
	const flagMs = flagTime(
		timelines.map((t) => t.laps.map((lap) => lap.end_ms)),
		effective.required_laps
	);
	const standings = rankTeams(
		teams.map((team, i) => teamStanding(team, timelines[i], effective, flagMs))
	);
	return { status: relayStatus(rules, standings), flag_ms: flagMs, standings };
}
