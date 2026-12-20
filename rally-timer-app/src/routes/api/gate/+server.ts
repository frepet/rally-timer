import { json, error, type RequestEvent } from '@sveltejs/kit';
import { sql } from '../../../lib/server/db';
import { registerGate } from '../../../lib/server/gateAuth';
import { gateRegisterSchema } from '../../../lib/server/schemas';

export async function GET(): Promise<Response> {
	const gates = await sql`
		SELECT
			g.id,
			g.name,
			g.last_seen,
			g.stage_id,
			a.event_id AS assigned_event_id,
			e.name AS assigned_event_name,
			e.type AS assigned_event_type,
			g.created_at,
			g.status,
			s.name AS stage_name
		FROM gates g
		LEFT JOIN stages s ON s.id = g.stage_id
		LEFT JOIN gate_assignments a ON a.gate_id=g.id AND a.released_at IS NULL
		LEFT JOIN events e ON e.id = a.event_id
		ORDER BY g.last_seen DESC
	`;
	return json(
		gates.map((g) => ({ ...g, last_seen: Number(g.last_seen), created_at: Number(g.created_at) }))
	);
}

export async function POST(event: RequestEvent): Promise<Response> {
	let body: unknown;
	try {
		body = await event.request.json();
	} catch {
		throw error(400, 'Invalid JSON');
	}
	const parsed = gateRegisterSchema.safeParse(body);
	if (!parsed.success) return json({ errors: parsed.error.flatten() }, { status: 400 });

	return registerGate(event, parsed.data);
}
