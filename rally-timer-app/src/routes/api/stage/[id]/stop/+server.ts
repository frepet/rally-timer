import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { sql as db } from '$lib/server/db';
import { requireStageEvent } from '$lib/server/events/eventContext';
import { assertEventSelection } from '$lib/server/events/eventSelection';
import { emitStageFlow } from '$lib/server/realtime/stageFlow';

export async function POST(event: RequestEvent): Promise<Response> {
	return db.begin(async (tx) => {
		const sql = tx as unknown as typeof db;
		await throwIfNotAdmin(event);
		const appEvent = await requireStageEvent(Number(event.params.id), true, sql);
		assertEventSelection(event.url, appEvent.id);
		const stageId = Number(event.params.id);
		if (!stageId) throw error(400, 'Invalid stage id');

		const now = Date.now();

		// Remove every not-yet-started driver (scheduled in the future). Drivers
		// whose start time has already passed keep their start_event. Removed
		// drivers re-enter the start order automatically (no start_event anymore).
		const removed = await sql`
		DELETE FROM start_events
		WHERE stage_id = ${stageId} AND ts_ms > ${now}
		RETURNING id
	`;

		await emitStageFlow({ stage_id: stageId, action: 'stop' });

		return json({ removed: removed.length }, { status: 200 });
	});
}
