import { error, json, type RequestEvent } from '@sveltejs/kit';

import { requireGateCrypto } from '$lib/server/auth/gateAuth';
import { fetchGateCredentials, touchGates } from '$lib/server/gates/gateQueries';
import { handleStoredPasses, storePass } from '$lib/server/gates/passIngestion';
import { readSignedBody } from '$lib/server/http/body';
import { countUnknownGatePass } from '$lib/server/metrics/appMetrics';
import { gatePassSchema } from '$lib/server/schemas/gates';

/** Receives a single gate pass. */
export async function POST(event: RequestEvent): Promise<Response> {
	const { text, body: pass } = await readSignedBody(event, gatePassSchema);
	const gate = (await fetchGateCredentials([pass.gate_id])).get(pass.gate_id);
	if (!gate) {
		countUnknownGatePass();
		throw error(404, 'Gate not registered');
	}
	await requireGateCrypto(event, gate, text);

	const stored = await storePass(pass);
	await touchGates([pass.gate_id]);
	if (!stored) return json({ stored: false, duplicate: true });
	await handleStoredPasses([stored]);
	return json({ stored: true, event_id: stored.id }, { status: 201 });
}
