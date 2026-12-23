import type {
	RelayDriverStats,
	RelayPass,
	RelayRace,
	RelayRules,
	RelayStanding,
	RelayTeamInput
} from './race';

export const S = 1000; // seconds → ms
export const START = 1_700_000_000_000;

export function rules(over: Partial<RelayRules> = {}): RelayRules {
	return {
		started_at: START,
		closed_at: null,
		required_laps: 500,
		cooldown_ms: 5 * S,
		min_change_ms: 180 * S,
		...over
	};
}

/** Team `id` with drivers named by the given letters; tag = `${id}-${letter}`. */
export function team(id: number, letters: string[], name = `Team ${id}`): RelayTeamInput {
	return {
		team_id: id,
		team_name: name,
		color: '#dc2626',
		members: letters.map((l, i) => ({
			driver_id: id * 100 + i,
			driver_name: l,
			tag: `${id}-${l}`
		}))
	};
}

/** Crossings for team `id`: [letter, seconds after start]. */
export function passes(id: number, list: [string, number][]): RelayPass[] {
	return list.map(([l, sec]) => ({ tag: `${id}-${l}`, timestamp: START + sec * S }));
}

export function only(race: RelayRace, teamId = 1): RelayStanding {
	const s = race.standings.find((x) => x.team_id === teamId);
	if (!s) throw new Error(`team ${teamId} missing`);
	return s;
}

export function driver(s: RelayStanding, name: string): RelayDriverStats {
	const d = s.drivers.find((x) => x.driver_name === name);
	if (!d) throw new Error(`driver ${name} missing`);
	return d;
}
