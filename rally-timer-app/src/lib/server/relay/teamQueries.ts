import { error } from '@sveltejs/kit';

import type { RelayMember, RelayTeamInput } from '$lib/domain/relay/race';
import { sql, type Sql } from '$lib/server/db';

export type RelayTeamFields = { name: string; color: string };

/** Teams in creation order, members by name. */
export async function fetchRelayTeams(eventId: number, tx: Sql = sql): Promise<RelayTeamInput[]> {
	const teams = await tx<(RelayTeamFields & { id: number })[]>`
		SELECT id, name, color FROM relay_teams
		WHERE event_id = ${eventId} ORDER BY created_at, id
	`;
	const members = await tx<(RelayMember & { team_id: number })[]>`
		SELECT m.team_id, d.id AS driver_id, d.name AS driver_name, d.tag
		FROM relay_team_members m
		JOIN drivers d ON d.id = m.driver_id
		WHERE m.event_id = ${eventId}
		ORDER BY d.name, d.id
	`;
	return teams.map((team) => ({
		team_id: team.id,
		team_name: team.name,
		color: team.color,
		members: members
			.filter((member) => member.team_id === team.id)
			.map(({ driver_id, driver_name, tag }) => ({ driver_id, driver_name, tag }))
	}));
}

export async function createRelayTeam(
	tx: Sql,
	eventId: number,
	{ name, color }: RelayTeamFields
): Promise<number> {
	const [team] = await tx<{ id: number }[]>`
		INSERT INTO relay_teams (event_id, name, color, created_at)
		VALUES (${eventId}, ${name}, ${color}, ${Date.now()})
		RETURNING id
	`;
	return team.id;
}

/** Locks a team of this event for a change, or refuses. */
export async function lockRelayTeam(tx: Sql, eventId: number, teamId: number): Promise<void> {
	const [team] = await tx`
		SELECT id FROM relay_teams WHERE id = ${teamId} AND event_id = ${eventId} FOR UPDATE
	`;
	if (!team) throw error(404, 'Team not found');
}

export async function updateRelayTeam(
	tx: Sql,
	teamId: number,
	{ name, color }: Partial<RelayTeamFields>
): Promise<void> {
	await tx`
		UPDATE relay_teams SET
			name  = COALESCE(${name ?? null}, name),
			color = COALESCE(${color ?? null}, color)
		WHERE id = ${teamId}
	`;
}

export async function countTeamMembers(tx: Sql, teamId: number): Promise<number> {
	const members = await tx`SELECT driver_id FROM relay_team_members WHERE team_id = ${teamId}`;
	return members.length;
}

export async function deleteRelayTeam(tx: Sql, teamId: number): Promise<void> {
	await tx`DELETE FROM relay_teams WHERE id = ${teamId}`;
}

/** Places the driver in the team instead of their current one; null leaves them without. */
export async function setDriverTeam(
	tx: Sql,
	eventId: number,
	driverId: number,
	teamId: number | null
): Promise<void> {
	await tx`
		DELETE FROM relay_team_members WHERE event_id = ${eventId} AND driver_id = ${driverId}
	`;
	if (teamId === null) return;
	await lockRelayTeam(tx, eventId, teamId);
	await tx`
		INSERT INTO relay_team_members (event_id, team_id, driver_id)
		VALUES (${eventId}, ${teamId}, ${driverId})
	`;
}
