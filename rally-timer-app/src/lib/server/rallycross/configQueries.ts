import { error } from '@sveltejs/kit';

import type { RallycrossConfig } from '$lib/contracts/rallycross';
import { rallycrossGateChangeError } from '$lib/domain/rallycross/heatRules';
import { toNumber } from '$lib/server/bigint';
import { sql, type Sql } from '$lib/server/db';
import { releaseEventGates, replaceEventGate } from '$lib/server/gates/gateAssignments';

import { fetchActiveHeat } from './heatQueries';

export async function fetchRallycrossConfig(
	eventId: number,
	tx: Sql = sql
): Promise<RallycrossConfig> {
	const [row] = await tx<RallycrossConfig[]>`
		SELECT gate_id, cooldown_ms, started_at, max_per_heat, required_laps
		FROM rallycross WHERE event_id = ${eventId}
	`;
	if (!row) throw new Error(`Rallycross settings missing for event ${eventId}`);
	return { ...row, started_at: toNumber(row.started_at) };
}

/** Refuses while a heat is running. The event has to be locked. */
export async function requireGateChangeAllowed(tx: Sql, eventId: number): Promise<void> {
	const refusal = rallycrossGateChangeError((await fetchActiveHeat(eventId, tx)) !== null);
	if (refusal) throw error(409, refusal);
}

export type RallycrossConfigUpdate = Partial<Omit<RallycrossConfig, 'started_at'>>;

/** Changes the given settings; the gate only while no heat is running. */
export async function updateRallycrossConfig(
	tx: Sql,
	eventId: number,
	{ gate_id, cooldown_ms, max_per_heat, required_laps }: RallycrossConfigUpdate
): Promise<void> {
	if (gate_id !== undefined) {
		await requireGateChangeAllowed(tx, eventId);
		await replaceEventGate(tx, eventId, gate_id);
		await tx`UPDATE rallycross SET gate_id = ${gate_id} WHERE event_id = ${eventId}`;
	}
	await tx`
		UPDATE rallycross SET
			cooldown_ms   = COALESCE(${cooldown_ms ?? null}, cooldown_ms),
			max_per_heat  = COALESCE(${max_per_heat ?? null}, max_per_heat),
			required_laps = COALESCE(${required_laps ?? null}, required_laps)
		WHERE event_id = ${eventId}
	`;
}

/** Marks the event as begun, unless it already is. */
export async function markRallycrossStarted(tx: Sql, eventId: number, now: number): Promise<void> {
	await tx`
		UPDATE rallycross SET started_at = ${now} WHERE event_id = ${eventId} AND started_at IS NULL
	`;
}

/** Removes every heat and restores the settings a new event has. */
export async function resetRallycross(tx: Sql, eventId: number): Promise<void> {
	await releaseEventGates(tx, eventId);
	await tx`DELETE FROM rallycross_heats WHERE event_id = ${eventId}`;
	await tx`
		UPDATE rallycross SET
			started_at = NULL, gate_id = NULL,
			max_per_heat = DEFAULT, required_laps = DEFAULT, cooldown_ms = DEFAULT
		WHERE event_id = ${eventId}
	`;
}
