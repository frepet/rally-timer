import { error, json, type RequestEvent } from '@sveltejs/kit';

import { requireGateCrypto } from '$lib/server/auth/gateAuth';
import { fetchGateCredentials, touchGates } from '$lib/server/gates/gateQueries';
import { gateHeartbeats } from '$lib/server/metrics/appMetrics';

export async function POST(event: RequestEvent): Promise<Response> {
	const id = event.params.id ?? '';
	const gate = (await fetchGateCredentials([id])).get(id);
	if (!gate) throw error(404, 'Gate not registered');
	await requireGateCrypto(event, gate, '');

	await touchGates([id]);
	gateHeartbeats.inc({ gate_id: id });
	return json({ ok: true });
}
