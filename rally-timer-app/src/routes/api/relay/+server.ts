import { error, json, type RequestEvent } from '@sveltejs/kit';

import { relayConfigChangeError } from '$lib/domain/relay/adminRules';
import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { sql as db } from '$lib/server/db';
import { requireEvent, requireMutableEvent } from '$lib/server/events/eventContext';
import { assignGate, releaseEventGates } from '$lib/server/gates/eventGates';
import { fetchRelayConfig, loadRelayRace } from '$lib/server/relay/relayData';
import { relayConfigSchema } from '$lib/server/schemas';

export async function GET(event: RequestEvent): Promise<Response> {
	const appEvent = await requireEvent(event.url, 'relay');
	const { config, teams, race } = await loadRelayRace(appEvent.id);
	let gate_name: string | null = null;
	if (config.gate_id) {
		const [g] = await db<{ name: string | null }[]>`
			SELECT name FROM gates WHERE id = ${config.gate_id}
		`;
		gate_name = g?.name ?? null;
	}
	return json({
		...config,
		gate_name,
		teams: teams.map((t) => ({
			id: t.team_id,
			name: t.team_name,
			color: t.color,
			members: t.members.map((m) => ({ driver_id: m.driver_id, driver_name: m.driver_name }))
		})),
		race
	});
}

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	let body: unknown;
	try {
		body = await event.request.json();
	} catch {
		throw error(400, 'Invalid JSON');
	}
	const parsed = relayConfigSchema.safeParse(body);
	if (!parsed.success) return json({ errors: parsed.error.flatten() }, { status: 400 });
	const { gate_id, cooldown_ms, required_laps, min_change_ms } = parsed.data;

	return db.begin(async (tx) => {
		const sql = tx as unknown as typeof db;
		const appEvent = await requireMutableEvent(event.url, 'relay', sql);
		const current = await fetchRelayConfig(appEvent.id, sql);
		const reason = relayConfigChangeError(current, { cooldown_ms, required_laps, min_change_ms });
		if (reason) throw error(409, reason);

		if (gate_id !== undefined && gate_id !== current.gate_id) {
			await releaseEventGates(sql, appEvent.id);
			if (gate_id !== null) await assignGate(sql, gate_id, appEvent.id);
			await sql`UPDATE relay SET gate_id = ${gate_id} WHERE event_id = ${appEvent.id}`;
		}
		if (cooldown_ms !== undefined)
			await sql`UPDATE relay SET cooldown_ms = ${cooldown_ms} WHERE event_id = ${appEvent.id}`;
		if (required_laps !== undefined)
			await sql`UPDATE relay SET required_laps = ${required_laps} WHERE event_id = ${appEvent.id}`;
		if (min_change_ms !== undefined)
			await sql`UPDATE relay SET min_change_ms = ${min_change_ms} WHERE event_id = ${appEvent.id}`;

		return json(await fetchRelayConfig(appEvent.id, sql));
	});
}
