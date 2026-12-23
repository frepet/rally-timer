import { error } from '@sveltejs/kit';

import type { RelayConfig, RelayTeam } from '$lib/contracts/relay';
import { relayConfigChangeError } from '$lib/domain/relay/adminRules';
import { buildRelayRace } from '$lib/domain/relay/buildRace';
import type { RelayPass, RelayRace, RelayRules, RelayTeamInput } from '$lib/domain/relay/race';
import { toNumber } from '$lib/server/bigint';
import { sql, type Sql } from '$lib/server/db';
import { replaceEventGate } from '$lib/server/gates/gateAssignments';

import { fetchRelayTeams } from './teamQueries';

export async function fetchRelayConfig(eventId: number, tx: Sql = sql): Promise<RelayConfig> {
	const [row] = await tx<RelayConfig[]>`
		SELECT gate_id, cooldown_ms, required_laps, min_change_ms, started_at, closed_at
		FROM relay WHERE event_id = ${eventId}
	`;
	if (!row) throw new Error(`Relay settings missing for event ${eventId}`);
	return { ...row, started_at: toNumber(row.started_at), closed_at: toNumber(row.closed_at) };
}

export type RelayConfigUpdate = Partial<Omit<RelayConfig, 'started_at' | 'closed_at'>>;

/** Changes the given settings; the race rules only before the start. */
export async function updateRelayConfig(
	tx: Sql,
	eventId: number,
	{ gate_id, ...rules }: RelayConfigUpdate
): Promise<RelayConfig> {
	const current = await fetchRelayConfig(eventId, tx);
	const reason = relayConfigChangeError(current, rules);
	if (reason) throw error(409, reason);

	if (gate_id !== undefined && gate_id !== current.gate_id) {
		await replaceEventGate(tx, eventId, gate_id);
		await tx`UPDATE relay SET gate_id = ${gate_id} WHERE event_id = ${eventId}`;
	}
	const { cooldown_ms, required_laps, min_change_ms } = { ...current, ...rules };
	await tx`
		UPDATE relay SET
			cooldown_ms   = ${cooldown_ms},
			required_laps = ${required_laps},
			min_change_ms = ${min_change_ms}
		WHERE event_id = ${eventId}
	`;
	return fetchRelayConfig(eventId, tx);
}

/** Moves the start and the end of the race; null clears either. */
export async function setRelayTimes(
	tx: Sql,
	eventId: number,
	{ started_at, closed_at }: Pick<RelayConfig, 'started_at' | 'closed_at'>
): Promise<void> {
	await tx`
		UPDATE relay SET started_at = ${started_at}, closed_at = ${closed_at}
		WHERE event_id = ${eventId}
	`;
}

/** Raw gate passes captured for the event, from the start on, for the given tags. */
async function fetchRelayPasses(
	eventId: number,
	startedAt: number,
	tags: string[]
): Promise<RelayPass[]> {
	if (tags.length === 0) return [];
	const rows = await sql<RelayPass[]>`
		SELECT ge.tag, ge.timestamp
		FROM gate_events ge
		JOIN gate_event_events gee ON gee.gate_event_id = ge.id
		WHERE gee.event_id = ${eventId}
		  AND ge.tag = ANY(${tags})
		  AND ge.timestamp >= ${startedAt}
		ORDER BY ge.timestamp
	`;
	return rows.map((row) => ({ tag: row.tag, timestamp: Number(row.timestamp) }));
}

/** Latest pass captured for the event (any tag), or null. */
export async function fetchLatestRelayPass(tx: Sql, eventId: number): Promise<number | null> {
	const [row] = await tx<{ latest: number | null }[]>`
		SELECT MAX(ge.timestamp) AS latest
		FROM gate_events ge
		JOIN gate_event_events gee ON gee.gate_event_id = ge.id
		WHERE gee.event_id = ${eventId}
	`;
	return toNumber(row.latest);
}

function relayRules(config: RelayConfig): RelayRules | null {
	const { started_at } = config;
	return started_at === null ? null : { ...config, started_at };
}

const toContract = (team: RelayTeamInput): RelayTeam => ({
	id: team.team_id,
	name: team.team_name,
	color: team.color,
	members: team.members.map(({ driver_id, driver_name }) => ({ driver_id, driver_name }))
});

/** The race as it stands, computed from the captured passes. */
export async function fetchRelayRace(
	eventId: number
): Promise<{ config: RelayConfig; teams: RelayTeam[]; race: RelayRace }> {
	const config = await fetchRelayConfig(eventId);
	const teams = await fetchRelayTeams(eventId);
	const rules = relayRules(config);
	const tags = teams.flatMap((team) => team.members.map((member) => member.tag));
	const passes = rules ? await fetchRelayPasses(eventId, rules.started_at, tags) : [];
	return { config, teams: teams.map(toContract), race: buildRelayRace(teams, passes, rules) };
}
