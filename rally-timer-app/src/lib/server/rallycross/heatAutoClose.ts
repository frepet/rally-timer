import { heatIsComplete } from '$lib/domain/rallycross/heatCompletion';

import { sql } from '$lib/server/db';

/** A gate pass that was just stored (duplicates excluded). */
export interface StoredPass {
	id: number;
	gate_id: string;
	tag: string;
	timestamp_ms: number;
}

/**
 * Close the running rallycross heat once every non-DNF driver has taken the
 * chequered flag, at the timestamp of the pass that completed it — not batch
 * order, the batch's last pass or server time.
 *
 * New passes only decide which events need checking. Completion is then
 * evaluated over all of the heat's passes in timestamp order, each against the
 * passes up to and including it, and the first that completes the heat closes
 * it. So the result is the true completion time even if the completing pass
 * was stored earlier (a failed auto-close, or a concurrent request that stored
 * it but hasn't run its UPDATE yet) or arrives after later passes.
 *
 * Config, heat, entries and passes are loaded once per gate and event; the
 * candidates are evaluated in memory.
 */
export async function autoCloseHeats(passes: StoredPass[]): Promise<void> {
	const byGate = new Map<string, StoredPass[]>();
	for (const p of passes) {
		const list = byGate.get(p.gate_id);
		if (list) list.push(p);
		else byGate.set(p.gate_id, [p]);
	}

	for (const [gateId, gatePasses] of byGate) {
		const passIds = gatePasses.map((p) => p.id);
		// Unlocked rallycross events timed by this gate that the new passes were linked to.
		const configs = await sql<{ event_id: number; cooldown_ms: number }[]>`
			SELECT r.event_id, r.cooldown_ms
			FROM rallycross r JOIN events e ON e.id = r.event_id
			WHERE r.gate_id = ${gateId} AND NOT e.is_locked
			  AND EXISTS (
				SELECT 1 FROM gate_event_events gee
				WHERE gee.event_id = r.event_id AND gee.gate_event_id = ANY(${passIds})
			  )
		`;
		for (const rx of configs) await autoCloseEventHeat(rx, gateId, gatePasses);
	}
}

async function autoCloseEventHeat(
	rx: { event_id: number; cooldown_ms: number },
	gateId: string,
	newPasses: StoredPass[]
): Promise<void> {
	const [heat] = await sql<{ id: number; required_laps: number; started_at: number }[]>`
		SELECT id, required_laps, started_at
		FROM rallycross_heats
		WHERE event_id = ${rx.event_id} AND started_at IS NOT NULL AND closed_at IS NULL
		LIMIT 1
	`;
	if (!heat) return;

	const entries = await sql<{ driver_id: number; tag: string; ts_ms: number; dnf: boolean }[]>`
		SELECT rhe.driver_id, d.tag, rhe.ts_ms, rhe.dnf
		FROM rallycross_heat_entries rhe
		JOIN drivers d ON d.id = rhe.driver_id
		WHERE rhe.heat_id = ${heat.id}
	`;
	const racing = entries.filter((e) => !e.dnf);
	if (!racing.length) return;

	const minStart = Math.min(...racing.map((e) => Number(e.ts_ms)));
	const eventPasses = (
		await sql<{ tag: string; timestamp: number }[]>`
			SELECT ge.tag, ge.timestamp
			FROM gate_events ge JOIN gate_event_events gee ON gee.gate_event_id = ge.id
			WHERE gee.event_id = ${rx.event_id} AND ge.gate_id = ${gateId}
			  AND ge.tag = ANY(${racing.map((e) => e.tag)})
			  AND ge.timestamp >= ${minStart}
			ORDER BY ge.timestamp
		`
	).map((p) => ({ tag: p.tag, timestamp: Number(p.timestamp) }));

	// (gate, tag, timestamp) is unique, so a new pass affects this heat exactly
	// when it appears among its racing passes (other tags can't change completion).
	const passKeys = new Set(eventPasses.map((p) => `${p.tag}:${p.timestamp}`));
	if (!newPasses.some((n) => passKeys.has(`${n.tag}:${n.timestamp_ms}`))) return;

	const candidates = [...new Set(eventPasses.map((p) => p.timestamp))];
	for (const ts of candidates) {
		const upTo = eventPasses.filter((p) => p.timestamp <= ts);
		if (!heatIsComplete(entries, upTo, heat.required_laps, rx.cooldown_ms)) continue;
		await sql`
			UPDATE rallycross_heats SET closed_at = ${ts}
			WHERE id = ${heat.id} AND closed_at IS NULL
		`;
		return;
	}
}
