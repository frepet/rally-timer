import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { sql as db } from '$lib/server/db';
import { requireMutableEvent } from '$lib/server/events/eventContext';
import { relayTeamSchema } from '$lib/server/schemas';

export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const parsed = relayTeamSchema.safeParse(await event.request.json().catch(() => null));
	if (!parsed.success) throw error(400, 'Provide a team name and colour');
	return db.begin(async (tx) => {
		const sql = tx as unknown as typeof db;
		const appEvent = await requireMutableEvent(event.url, 'relay', sql);
		const [row] = await sql<{ id: number }[]>`
			INSERT INTO relay_teams (event_id, name, color, created_at)
			VALUES (${appEvent.id}, ${parsed.data.name}, ${parsed.data.color.toLowerCase()}, ${Date.now()})
			RETURNING id
		`;
		return json({ id: row.id }, { status: 201 });
	});
}
