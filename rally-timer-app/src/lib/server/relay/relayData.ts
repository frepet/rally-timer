import { buildRelayRace } from '$lib/domain/relay/buildRace';
import type { RelayPass, RelayRace, RelayRules, RelayTeamInput } from '$lib/domain/relay/race';
import { sql as db } from '$lib/server/db';

export type RelayConfig = {
	gate_id: string | null;
	cooldown_ms: number;
	required_laps: number;
	min_change_ms: number;
	started_at: number | null;
	closed_at: number | null;
};

export type RelayTeamRow = RelayTeamInput & { created_at: number };

const toMs = (v: number | string | null): number | null => (v === null ? null : Number(v));

export async function fetchRelayConfig(eventId: number, sql: typeof db = db): Promise<RelayConfig> {
	const [row] = await sql<
		{
			gate_id: string | null;
			cooldown_ms: number;
			required_laps: number;
			min_change_ms: number;
			started_at: string | number | null;
			closed_at: string | number | null;
		}[]
	>`
		SELECT gate_id, cooldown_ms, required_laps, min_change_ms, started_at, closed_at
		FROM relay WHERE event_id = ${eventId}
	`;
	if (!row) throw new Error('Relay row missing');
	return {
		gate_id: row.gate_id,
		cooldown_ms: Number(row.cooldown_ms),
		required_laps: Number(row.required_laps),
		min_change_ms: Number(row.min_change_ms),
		started_at: toMs(row.started_at),
		closed_at: toMs(row.closed_at)
	};
}

/** Teams in creation order, members by name. */
export async function fetchRelayTeams(
	eventId: number,
	sql: typeof db = db
): Promise<RelayTeamRow[]> {
	const teams = await sql<
		{ id: number; name: string; color: string; created_at: string | number }[]
	>`
		SELECT id, name, color, created_at FROM relay_teams
		WHERE event_id = ${eventId} ORDER BY created_at, id
	`;
	const members = await sql<
		{ team_id: number; driver_id: number; driver_name: string; tag: string }[]
	>`
		SELECT m.team_id, d.id AS driver_id, d.name AS driver_name, d.tag
		FROM relay_team_members m
		JOIN drivers d ON d.id = m.driver_id
		WHERE m.event_id = ${eventId}
		ORDER BY d.name, d.id
	`;
	return teams.map((t) => ({
		team_id: t.id,
		team_name: t.name,
		color: t.color,
		created_at: Number(t.created_at),
		members: members
			.filter((m) => m.team_id === t.id)
			.map((m) => ({ driver_id: m.driver_id, driver_name: m.driver_name, tag: m.tag }))
	}));
}

/** Raw gate passes captured for the event, from the start on, for the given tags. */
export async function fetchRelayPasses(
	eventId: number,
	startedAt: number,
	tags: string[],
	sql: typeof db = db
): Promise<RelayPass[]> {
	if (tags.length === 0) return [];
	const rows = await sql<{ tag: string; timestamp: string | number }[]>`
		SELECT ge.tag, ge.timestamp
		FROM gate_events ge
		JOIN gate_event_events gee ON gee.gate_event_id = ge.id
		WHERE gee.event_id = ${eventId}
		  AND ge.tag = ANY(${tags})
		  AND ge.timestamp >= ${startedAt}
		ORDER BY ge.timestamp
	`;
	return rows.map((r) => ({ tag: r.tag, timestamp: Number(r.timestamp) }));
}

/** Latest pass captured for the event (any tag), or null. */
export async function fetchLatestRelayPass(
	eventId: number,
	sql: typeof db = db
): Promise<number | null> {
	const [row] = await sql<{ latest: string | number | null }[]>`
		SELECT MAX(ge.timestamp) AS latest
		FROM gate_events ge
		JOIN gate_event_events gee ON gee.gate_event_id = ge.id
		WHERE gee.event_id = ${eventId}
	`;
	return toMs(row?.latest ?? null);
}

export function relayRules(cfg: RelayConfig): RelayRules | null {
	if (cfg.started_at === null) return null;
	return {
		started_at: cfg.started_at,
		closed_at: cfg.closed_at,
		required_laps: cfg.required_laps,
		cooldown_ms: cfg.cooldown_ms,
		min_change_ms: cfg.min_change_ms
	};
}

export async function loadRelayRace(
	eventId: number,
	sql: typeof db = db
): Promise<{ config: RelayConfig; teams: RelayTeamRow[]; race: RelayRace }> {
	const config = await fetchRelayConfig(eventId, sql);
	const teams = await fetchRelayTeams(eventId, sql);
	const rules = relayRules(config);
	const passes = rules
		? await fetchRelayPasses(
				eventId,
				rules.started_at,
				teams.flatMap((t) => t.members.map((m) => m.tag)),
				sql
			)
		: [];
	return { config, teams, race: buildRelayRace(teams, passes, rules) };
}
