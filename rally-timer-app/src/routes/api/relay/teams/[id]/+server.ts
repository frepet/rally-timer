import { error, json, type RequestEvent } from '@sveltejs/kit';

import { relayTeamDeleteError } from '$lib/domain/relay/adminRules';
import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { sql as db } from '$lib/server/db';
import { requireMutableEvent } from '$lib/server/events/eventContext';
import { fetchRelayConfig } from '$lib/server/relay/relayData';
import { relayTeamPatchSchema } from '$lib/server/schemas';

async function requireTeam(sql: typeof db, teamId: number, eventId: number): Promise<void> {
	if (!Number.isSafeInteger(teamId) || teamId <= 0) throw error(400, 'Invalid team id');
	const [team] = await sql`
		SELECT id FROM relay_teams WHERE id = ${teamId} AND event_id = ${eventId} FOR UPDATE
	`;
	if (!team) throw error(404, 'Team not found');
}

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const parsed = relayTeamPatchSchema.safeParse(await event.request.json().catch(() => null));
	if (!parsed.success) throw error(400, 'Invalid team update');
	return db.begin(async (tx) => {
		const sql = tx as unknown as typeof db;
		const appEvent = await requireMutableEvent(event.url, 'relay', sql);
		const teamId = Number(event.params.id);
		await requireTeam(sql, teamId, appEvent.id);
		if (parsed.data.name !== undefined)
			await sql`UPDATE relay_teams SET name = ${parsed.data.name} WHERE id = ${teamId}`;
		if (parsed.data.color !== undefined)
			await sql`UPDATE relay_teams SET color = ${parsed.data.color.toLowerCase()} WHERE id = ${teamId}`;
		return json({ updated: true });
	});
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	return db.begin(async (tx) => {
		const sql = tx as unknown as typeof db;
		const appEvent = await requireMutableEvent(event.url, 'relay', sql);
		const teamId = Number(event.params.id);
		await requireTeam(sql, teamId, appEvent.id);
		const members = await sql`SELECT driver_id FROM relay_team_members WHERE team_id = ${teamId}`;
		const reason = relayTeamDeleteError(await fetchRelayConfig(appEvent.id, sql), members.length);
		if (reason) throw error(409, reason);
		await sql`DELETE FROM relay_teams WHERE id = ${teamId}`;
		return new Response(null, { status: 204 });
	});
}
