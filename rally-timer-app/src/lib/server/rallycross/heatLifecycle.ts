import { error } from '@sveltejs/kit';

import { buildHeatLeaderboard } from '$lib/domain/rallycross/heatResults';
import type { Sql } from '$lib/server/db';

import { fetchRallycrossConfig, markRallycrossStarted } from './configQueries';
import { fetchActiveHeat, fetchHeat, fetchHeatEntries } from './heatQueries';
import { fetchTimedEntries } from './heatResultQueries';

async function setHeatClosed(tx: Sql, heatId: number, closedAt: number): Promise<void> {
	await tx`UPDATE rallycross_heats SET closed_at = ${closedAt} WHERE id = ${heatId}`;
}

async function markDnf(tx: Sql, heatId: number, driverIds: number[]): Promise<void> {
	await tx`
		UPDATE rallycross_heat_entries SET dnf = true
		WHERE heat_id = ${heatId} AND driver_id = ANY(${driverIds})
	`;
}

/** Starts the heat for all its drivers now, and returns when that was. */
export async function startHeat(tx: Sql, eventId: number, heatId: number): Promise<number> {
	const heat = await fetchHeat(heatId, tx);
	if (heat.started_at !== null) throw error(409, 'The heat has already started');
	const { gate_id } = await fetchRallycrossConfig(eventId, tx);
	if (gate_id === null) throw error(409, 'Assign a gate before starting');
	if (await fetchActiveHeat(eventId, tx)) throw error(409, 'Close the active heat first');

	const now = Date.now();
	await tx`UPDATE rallycross_heats SET started_at = ${now} WHERE id = ${heatId}`;
	await tx`UPDATE rallycross_heat_entries SET ts_ms = ${now} WHERE heat_id = ${heatId}`;
	await markRallycrossStarted(tx, eventId, now);
	return now;
}

/** Ends a running heat: drivers who have not finished become DNF. Returns when it closed. */
export async function closeHeat(tx: Sql, eventId: number, heatId: number): Promise<number> {
	const heat = await fetchHeat(heatId, tx);
	if (heat.started_at === null) throw error(409, 'The heat has not started');
	if (heat.closed_at !== null) throw error(409, 'The heat is already closed');

	const { cooldown_ms } = await fetchRallycrossConfig(eventId, tx);
	const entries = await fetchTimedEntries(heat, eventId, tx);
	const unfinished = buildHeatLeaderboard(entries, heat.number, heat.required_laps, cooldown_ms)
		.filter((result) => !result.finished)
		.map((result) => result.driver_id);
	await markDnf(tx, heatId, unfinished);

	// Results only include passes until the heat closed, and a gate whose clock
	// runs ahead of the server's may already have stored one after "now".
	const closedAt = Math.max(Date.now(), ...entries.flatMap((entry) => entry.passes));
	await setHeatClosed(tx, heatId, closedAt);
	return closedAt;
}

/**
 * Closes a heat that was run without a gate, with the finishing order entered
 * by hand. Drivers left out of the order become DNF. Returns when it closed.
 */
export async function closeHeatByHand(
	tx: Sql,
	eventId: number,
	heatId: number,
	finishOrder: number[]
): Promise<number> {
	const heat = await fetchHeat(heatId, tx);
	if (heat.started_at !== null) throw error(409, 'A started heat cannot be closed by hand');
	if (heat.closed_at !== null) throw error(409, 'The heat is already closed');

	const driverIds = (await fetchHeatEntries(heatId, tx)).map((entry) => entry.driver_id);
	const unknown = finishOrder.find((driverId) => !driverIds.includes(driverId));
	if (unknown !== undefined) throw error(400, `Driver ${unknown} is not in this heat`);

	for (const [index, driverId] of finishOrder.entries()) {
		await tx`
			UPDATE rallycross_heat_entries SET manual_position = ${index + 1}
			WHERE heat_id = ${heatId} AND driver_id = ${driverId}
		`;
	}
	await markDnf(
		tx,
		heatId,
		driverIds.filter((driverId) => !finishOrder.includes(driverId))
	);
	const now = Date.now();
	await setHeatClosed(tx, heatId, now);
	await markRallycrossStarted(tx, eventId, now);
	return now;
}
