import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { sql as db } from '$lib/server/db';
import { requireMutableEvent } from '$lib/server/events/eventContext';
import { relayMemberSchema } from '$lib/server/schemas';

/**
 * Place a driver in a team, move them, or (team_id null) take them out. Allowed
 * mid-race: results are recomputed from the raw passes, so a fix applies to
 * every lap the driver has driven.
 */
export async function PUT(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const parsed = relayMemberSchema.safeParse(await event.request.json().catch(() => null));
	if (!parsed.success) throw error(400, 'Invalid team member');
	const { driver_id, team_id } = parsed.data;
	return db.begin(async (tx) => {
		const sql = tx as unknown as typeof db;
		const appEvent = await requireMutableEvent(event.url, 'relay', sql);
		const [participant] = await sql`
			SELECT driver_id FROM event_participants
			WHERE event_id = ${appEvent.id} AND driver_id = ${driver_id}
		`;
		if (!participant) throw error(400, 'Driver is not active in this event');
		await sql`
			DELETE FROM relay_team_members WHERE event_id = ${appEvent.id} AND driver_id = ${driver_id}
		`;
		if (team_id !== null) {
			const [team] = await sql`
				SELECT id FROM relay_teams WHERE id = ${team_id} AND event_id = ${appEvent.id}
			`;
			if (!team) throw error(404, 'Team not found');
			await sql`
				INSERT INTO relay_team_members (event_id, team_id, driver_id)
				VALUES (${appEvent.id}, ${team_id}, ${driver_id})
			`;
		}
		return json({ driver_id, team_id });
	});
}
