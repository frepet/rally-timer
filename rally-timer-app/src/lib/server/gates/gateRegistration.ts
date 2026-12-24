import { error } from '@sveltejs/kit';

import type { GateStatus } from '$lib/contracts/gates';
import { sql } from '$lib/server/db';
import type { GateRegistration } from '$lib/server/schemas/gates';

/**
 * Registers a gate, or re-registers a known one. New gates wait as 'pending'
 * for an admin; re-registration only refreshes last_seen. Nobody logs in to
 * register, so a known gate has to come back with the key it already has:
 * otherwise anyone could take over a gate that an admin has accepted.
 */
export async function registerGate(
	input: GateRegistration
): Promise<{ created: boolean; status: GateStatus }> {
	const now = Date.now();
	// Gates from before there were keys have none until they register again.
	const [known] = await sql<{ status: GateStatus }[]>`
		UPDATE gates SET last_seen = ${now}, public_key = ${input.public_key}
		WHERE id = ${input.id} AND (public_key IS NULL OR public_key = ${input.public_key})
		RETURNING status
	`;
	if (known) return { created: false, status: known.status };

	const [added] = await sql<{ status: GateStatus }[]>`
		INSERT INTO gates (id, name, last_seen, created_at, public_key, status)
		VALUES (${input.id}, ${input.name ?? null}, ${now}, ${now}, ${input.public_key}, 'pending')
		ON CONFLICT (id) DO NOTHING
		RETURNING status
	`;
	if (!added)
		throw error(409, 'This gate id is registered with another key; give the gate a new GATE_UUID');
	return { created: true, status: added.status };
}
