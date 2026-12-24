import { sql, type Sql } from '$lib/server/db';
import { log } from '$lib/server/log';
import { gatePasses, gatePassRssi } from '$lib/server/metrics/appMetrics';
import { autoCloseHeats } from '$lib/server/rallycross/heatAutoClose';
import { gatePassChannel } from '$lib/server/realtime/channels';
import type { GatePass } from '$lib/server/schemas/gates';
import { inTransaction } from '$lib/server/transaction';

import { captureGatePass } from './passCapture';

export type StoredPass = GatePass & { id: number; finishAdded: boolean };

/** Stores one pass and gives it to the event the gate serves; null if it was already stored. */
async function insertPass(tx: Sql, pass: GatePass): Promise<StoredPass | null> {
	const [row] = await tx<{ id: number }[]>`
		INSERT INTO gate_events (gate_id, tag, timestamp, rssi, synced_at)
		VALUES (${pass.gate_id}, ${pass.tag}, ${pass.timestamp_ms}, ${pass.rssi ?? null}, ${Date.now()})
		ON CONFLICT (gate_id, tag, timestamp) DO NOTHING
		RETURNING id
	`;
	if (!row) return null;
	const stored = { ...pass, id: row.id };
	return { ...stored, finishAdded: await captureGatePass(tx, stored) };
}

/** Stores one pass in a transaction of its own and counts the outcome. */
export async function storePass(pass: GatePass): Promise<StoredPass | null> {
	const { gate_id, rssi } = pass;
	try {
		const stored = await inTransaction((tx) => insertPass(tx, pass));
		gatePasses.inc({ gate_id, result: stored ? 'stored' : 'duplicate' });
		if (stored && rssi !== undefined) gatePassRssi.observe({ gate_id }, rssi);
		return stored;
	} catch (e) {
		gatePasses.inc({ gate_id, result: 'failed' });
		throw e;
	}
}

async function announcePass(pass: StoredPass): Promise<void> {
	const [owner] = await sql<{ event_id: number }[]>`
		SELECT event_id FROM gate_event_events WHERE gate_event_id = ${pass.id}
		ORDER BY event_id LIMIT 1
	`;
	await gatePassChannel.send({
		event_id: owner?.event_id ?? null,
		gate_id: pass.gate_id,
		tag: pass.tag,
		rssi: pass.rssi ?? null,
		timestamp_ms: pass.timestamp_ms
	});
}

/**
 * Everything that follows from newly stored passes: finished heats are closed
 * and live pages told. Best effort, because the passes are safe by now and a
 * failed request would make the gate send them again.
 */
export async function handleStoredPasses(passes: StoredPass[]): Promise<void> {
	if (passes.length === 0) return;
	try {
		await autoCloseHeats(passes);
	} catch (e) {
		log.error('Heat auto-close failed', {
			error: String(e),
			stack: e instanceof Error ? e.stack : undefined
		});
	}
	for (const pass of passes) {
		try {
			await announcePass(pass);
		} catch (e) {
			log.warn('Gate pass NOTIFY failed', { gate_id: pass.gate_id, error: String(e) });
		}
	}
}
