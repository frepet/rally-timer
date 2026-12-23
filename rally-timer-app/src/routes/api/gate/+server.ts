import { json, type RequestEvent } from '@sveltejs/kit';

import { listGates } from '$lib/server/gates/gateQueries';
import { registerGate } from '$lib/server/gates/gateRegistration';
import { readBody } from '$lib/server/http/body';
import { gateRegisterSchema } from '$lib/server/schemas/gates';

export async function GET(): Promise<Response> {
	return json(await listGates());
}

/** Called by the gate itself, so there is no admin check: a new gate waits for approval. */
export async function POST(event: RequestEvent): Promise<Response> {
	const input = await readBody(event, gateRegisterSchema);
	const { created, status } = await registerGate(input);
	return json({ id: input.id, registered: true, status }, { status: created ? 201 : 200 });
}
