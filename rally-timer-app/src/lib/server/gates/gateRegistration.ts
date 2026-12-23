import type { GateStatus } from '$lib/contracts/gates';
import { sql } from '$lib/server/db';
import type { GateRegistration } from '$lib/server/schemas/gates';

/**
 * Registers a gate, or re-registers a known one. New gates wait as 'pending'
 * for an admin; re-registration refreshes last_seen and the public key while
 * preserving the admin-managed name and status.
 */
export async function registerGate(
	input: GateRegistration
): Promise<{ created: boolean; status: GateStatus }> {
	const now = Date.now();
	const [known] = await sql<{ status: GateStatus }[]>`
		UPDATE gates SET last_seen = ${now}, public_key = ${input.public_key}
		WHERE id = ${input.id}
		RETURNING status
	`;
	if (known) return { created: false, status: known.status };

	const [added] = await sql<{ status: GateStatus }[]>`
		INSERT INTO gates (id, name, last_seen, created_at, public_key, status)
		VALUES (${input.id}, ${input.name ?? null}, ${now}, ${now}, ${input.public_key}, 'pending')
		RETURNING status
	`;
	return { created: true, status: added.status };
}
