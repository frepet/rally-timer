import { json, error, type RequestEvent } from '@sveltejs/kit';
import { sql } from '../../../lib/server/db';
import { requireGateCrypto } from '../../../lib/server/gateAuth';
import { gateEventSchema } from '../../../lib/server/schemas';
import { emitGateEvent } from '../../../lib/server/gateEvents';
import { log } from '../../../lib/server/log';
import { gatePasses, gatePassRssi } from '../../../lib/server/metrics';
import { captureGatePass } from '$lib/server/eventGates';
import { autoCloseHeats } from '$lib/server/heatAutoClose';

export async function POST(event: RequestEvent): Promise<Response> {
	let rawBody: string;
	try {
		rawBody = await event.request.text();
	} catch {
		throw error(400, 'Could not read request body');
	}

	let body: unknown;
	try {
		body = JSON.parse(rawBody);
	} catch {
		throw error(400, 'Invalid JSON');
	}

	const parsed = gateEventSchema.safeParse(body);
	if (!parsed.success) return json({ errors: parsed.error.flatten() }, { status: 400 });

	const { gate_id, timestamp_ms, tag, rssi } = parsed.data;
	const now = Date.now();

	const [gate] = await sql<
		{
			id: string;
			stage_id: number | null;
			public_key: string | null;
			status: string;
		}[]
	>`SELECT id, stage_id, public_key, status FROM gates WHERE id = ${gate_id}`;
	if (!gate) {
		gatePasses.inc({ gate_id: 'unknown', result: 'unknown_gate' });
		throw error(404, 'Gate not registered');
	}

	await requireGateCrypto(event, gate, rawBody);

	const row = await sql
		.begin(async (transaction) => {
			const tx = transaction as unknown as typeof sql;
			const [inserted] =
				await tx`INSERT INTO gate_events (gate_id,tag,timestamp,rssi,synced_at) VALUES (${gate_id},${tag},${timestamp_ms},${rssi ?? null},${now}) ON CONFLICT (gate_id,tag,timestamp) DO NOTHING RETURNING id`;
			if (inserted) await captureGatePass(tx, gate_id, inserted.id, timestamp_ms, tag);
			await tx`UPDATE gates SET last_seen=${now} WHERE id=${gate_id}`;
			return inserted;
		})
		.catch((e) => {
			gatePasses.inc({ gate_id, result: 'failed' });
			throw e;
		});
	if (!row) {
		gatePasses.inc({ gate_id, result: 'duplicate' });
		return json({ stored: false, duplicate: true });
	}
	gatePasses.inc({ gate_id, result: 'stored' });
	if (rssi != null) gatePassRssi.observe({ gate_id }, rssi);

	try {
		await autoCloseHeats([{ id: row.id, gate_id, tag, timestamp_ms }]);
	} catch (e) {
		log.error('gate-event heat auto-close failed', {
			gate_id,
			error: String(e),
			stack: e instanceof Error ? e.stack : undefined
		});
	}

	await emitGateEvent({ gate_id, tag, rssi: rssi ?? null, timestamp_ms });

	return json({ stored: true, event_id: row.id }, { status: 201 });
}
