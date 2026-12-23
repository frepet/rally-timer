import { json, type RequestEvent } from '@sveltejs/kit';

import { requireGateCrypto } from '$lib/server/auth/gateAuth';
import { fetchGateCredentials, touchGates } from '$lib/server/gates/gateQueries';
import { handleStoredPasses, type StoredPass, storePass } from '$lib/server/gates/passIngestion';
import { readSignedBody } from '$lib/server/http/body';
import { log } from '$lib/server/log';
import { countUnknownGatePass } from '$lib/server/metrics/appMetrics';
import { gateSyncSchema } from '$lib/server/schemas/gates';

/**
 * Receives a batch of gate passes. The gate drops the batch when the answer is
 * 200 and sends it again otherwise.
 */
export async function POST(event: RequestEvent): Promise<Response> {
	const { text, body } = await readSignedBody(event, gateSyncSchema);
	const gateIds = [...new Set(body.events.map((pass) => pass.gate_id))];
	const gates = await fetchGateCredentials(gateIds);
	// A 401 or 403 must reject the whole batch, so this comes before any pass
	// is stored. In practice a batch is always from one gate.
	for (const gate of gates.values()) await requireGateCrypto(event, gate, text);

	const stored: StoredPass[] = [];
	let skipped = 0; // from gates we don't know; sending them again won't help
	let failed = 0; // the gate must send these again
	for (const pass of body.events) {
		if (!gates.has(pass.gate_id)) {
			skipped++;
			countUnknownGatePass();
			continue;
		}
		try {
			const storedPass = await storePass(pass);
			if (storedPass) stored.push(storedPass);
		} catch (e) {
			failed++;
			log.error('Gate pass insert failed', { gate_id: pass.gate_id, error: String(e) });
		}
	}
	if (stored.length > 0) await touchGates(gateIds);
	await handleStoredPasses(stored);

	return json(
		{
			stored: stored.length,
			finish_added: stored.filter((pass) => pass.finishAdded).length,
			skipped,
			failed
		},
		{ status: failed > 0 ? 500 : 200 }
	);
}
