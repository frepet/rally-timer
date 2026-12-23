import { error, json } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { sql as db } from '$lib/server/db';
import { requireStageEvent } from '$lib/server/events/eventContext';
import { assertEventSelection } from '$lib/server/events/eventSelection';

import type { RequestEvent } from './$types';

export async function PATCH(event: RequestEvent): Promise<Response> {
	return db.begin(async (tx) => {
		const sql = tx as unknown as typeof db;
		await throwIfNotAdmin(event);
		const id = Number(event.params.id);
		if (!Number.isInteger(id) || id <= 0) throw error(400, 'Invalid id');
		const [parent] = await sql`SELECT stage_id FROM start_events WHERE id = ${id}`;
		if (!parent) throw error(404, 'Timing record not found');
		const appEvent = await requireStageEvent(Number(parent.stage_id), true, sql);
		assertEventSelection(event.url, appEvent.id);

		let body: unknown;
		try {
			body = await event.request.json();
		} catch {
			throw error(400, 'Invalid JSON');
		}
		const ts = Number((body as { timestamp?: unknown })?.timestamp);
		if (!Number.isInteger(ts) || ts <= 0)
			return json({ error: 'timestamp (ms) required' }, { status: 400 });
		const [row] = await sql`
		UPDATE start_events SET ts_ms = ${ts} WHERE id = ${id}
		RETURNING id, stage_id, driver_id, ts_ms
	`;
		return json(row ?? { error: 'Not found' }, { status: row ? 200 : 404 });
	});
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	return db.begin(async (tx) => {
		const sql = tx as unknown as typeof db;
		await throwIfNotAdmin(event);
		const id = Number(event.params.id);
		if (!Number.isInteger(id) || id <= 0) throw error(400, 'Invalid id');
		const [parent] = await sql`SELECT stage_id FROM start_events WHERE id = ${id}`;
		if (!parent) throw error(404, 'Timing record not found');
		const appEvent = await requireStageEvent(Number(parent.stage_id), true, sql);
		assertEventSelection(event.url, appEvent.id);
		const result = await sql`DELETE FROM start_events WHERE id = ${id}`;
		return new Response(null, { status: result.count ? 204 : 404 });
	});
}
