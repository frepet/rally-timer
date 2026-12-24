import { error } from '@sveltejs/kit';

import type { Gate } from '$lib/contracts/gates';
import type { GateCredentials } from '$lib/server/auth/gateAuth';
import { sql, type Sql } from '$lib/server/db';

import { openAssignment } from './gateAssignments';

export async function listGates(): Promise<Gate[]> {
	const gates = await sql<Gate[]>`
		SELECT
			g.id, g.name, g.last_seen, g.created_at, g.status,
			g.stage_id,
			s.name     AS stage_name,
			a.event_id AS assigned_event_id,
			e.name     AS assigned_event_name,
			e.type     AS assigned_event_type
		FROM gates g
		LEFT JOIN stages s ON s.id = g.stage_id
		LEFT JOIN gate_assignments a ON a.gate_id = g.id AND a.released_at IS NULL
		LEFT JOIN events e ON e.id = a.event_id
		ORDER BY g.last_seen DESC
	`;
	return gates.map((gate) => ({
		...gate,
		last_seen: Number(gate.last_seen),
		created_at: Number(gate.created_at)
	}));
}

export async function fetchGateName(gateId: string | null): Promise<string | null> {
	if (gateId === null) return null;
	const [gate] = await sql<{ name: string | null }[]>`SELECT name FROM gates WHERE id = ${gateId}`;
	return gate?.name ?? null;
}

/** What is needed to authenticate requests from these gates; unknown gates are left out. */
export async function fetchGateCredentials(
	gateIds: string[]
): Promise<Map<string, GateCredentials>> {
	if (gateIds.length === 0) return new Map();
	const gates = await sql<(GateCredentials & { id: string })[]>`
		SELECT id, public_key, status FROM gates WHERE id = ANY(${gateIds})
	`;
	return new Map(gates.map((gate) => [gate.id, gate]));
}

/** Records that the gates are online. */
export async function touchGates(gateIds: string[]): Promise<void> {
	await sql`UPDATE gates SET last_seen = ${Date.now()} WHERE id = ANY(${gateIds})`;
}

export async function renameGate(tx: Sql, gateId: string, name: string | null): Promise<void> {
	await tx`UPDATE gates SET name = ${name} WHERE id = ${gateId}`;
}

/** An admin's decision on a gate that asked to join. */
export async function setGateStatus(
	tx: Sql,
	gateId: string,
	status: Gate['status']
): Promise<void> {
	await tx`UPDATE gates SET status = ${status} WHERE id = ${gateId}`;
}

export async function deleteGate(tx: Sql, gateId: string): Promise<void> {
	// Gate mutex prevents a new assignment appearing between validation and deletion.
	const [gate] = await tx`SELECT id FROM gates WHERE id = ${gateId} FOR UPDATE`;
	if (!gate) throw error(404, 'Gate not found');
	if (await openAssignment(tx, gateId)) throw error(409, 'Disconnect this gate before deleting it');
	const history = await tx`
		SELECT ge.id FROM gate_events ge
		JOIN gate_event_events gee ON gee.gate_event_id = ge.id
		WHERE ge.gate_id = ${gateId} LIMIT 1
	`;
	if (history.length)
		throw error(409, 'This gate has saved event results; reject the gate instead of deleting it');
	await tx`DELETE FROM gates WHERE id = ${gateId}`;
}
