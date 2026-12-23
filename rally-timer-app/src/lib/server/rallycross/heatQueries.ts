import { error } from '@sveltejs/kit';

import type { Heat, HeatSummary } from '$lib/contracts/rallycross';
import type { HeatEntry } from '$lib/domain/rallycross/heat';
import { toNumber } from '$lib/server/bigint';
import { sql, type Sql } from '$lib/server/db';

const toHeat = (row: Heat): Heat => ({
	...row,
	started_at: toNumber(row.started_at),
	closed_at: toNumber(row.closed_at)
});

/** The event's heats, first heat first. */
export async function fetchHeats(eventId: number, tx: Sql = sql): Promise<Heat[]> {
	const heats = await tx<Heat[]>`
		SELECT id, number, required_laps, started_at, closed_at
		FROM rallycross_heats WHERE event_id = ${eventId} ORDER BY number
	`;
	return heats.map(toHeat);
}

export async function fetchHeat(heatId: number, tx: Sql = sql): Promise<Heat> {
	const [heat] = await tx<Heat[]>`
		SELECT id, number, required_laps, started_at, closed_at
		FROM rallycross_heats WHERE id = ${heatId}
	`;
	if (!heat) throw error(404, 'Heat not found');
	return toHeat(heat);
}

/** The heat that is started but not closed; an event has at most one. */
export async function fetchActiveHeat(eventId: number, tx: Sql = sql): Promise<Heat | null> {
	const [heat] = await tx<Heat[]>`
		SELECT id, number, required_laps, started_at, closed_at
		FROM rallycross_heats
		WHERE event_id = ${eventId} AND started_at IS NOT NULL AND closed_at IS NULL
		ORDER BY number DESC LIMIT 1
	`;
	return heat ? toHeat(heat) : null;
}

type HeatDriver = HeatSummary['drivers'][number];

async function fetchDriversByHeat(heatIds: number[], tx: Sql): Promise<Map<number, HeatDriver[]>> {
	if (heatIds.length === 0) return new Map();
	const rows = await tx<(HeatDriver & { heat_id: number })[]>`
		SELECT rhe.heat_id, d.id, d.name
		FROM rallycross_heat_entries rhe
		JOIN drivers d ON d.id = rhe.driver_id
		WHERE rhe.heat_id = ANY(${heatIds})
		ORDER BY rhe.heat_id, d.name
	`;
	const byHeat = Map.groupBy(rows, (row) => row.heat_id);
	return new Map(
		[...byHeat].map(([heatId, drivers]) => [heatId, drivers.map(({ id, name }) => ({ id, name }))])
	);
}

export async function fetchHeatSummaries(eventId: number, tx: Sql = sql): Promise<HeatSummary[]> {
	const heats = await fetchHeats(eventId, tx);
	const drivers = await fetchDriversByHeat(
		heats.map((heat) => heat.id),
		tx
	);
	return heats.map((heat) => ({ ...heat, drivers: drivers.get(heat.id) ?? [] }));
}

export type HeatEntryRow = Omit<HeatEntry, 'ts_ms' | 'passes'> & {
	driver_uuid: string;
	/** When the driver's heat started; null before the start and for heats entered by hand. */
	ts_ms: number | null;
};

export async function fetchHeatEntries(heatId: number, tx: Sql = sql): Promise<HeatEntryRow[]> {
	const rows = await tx<HeatEntryRow[]>`
		SELECT rhe.driver_id, d.name AS driver_name, d.class_id, c.name AS class_name,
		       d.uuid::text AS driver_uuid, d.tag, rhe.ts_ms, rhe.dnf, rhe.dnf_time_ms,
		       rhe.manual_position
		FROM rallycross_heat_entries rhe
		JOIN drivers d ON d.id = rhe.driver_id
		JOIN classes c ON c.id = d.class_id
		WHERE rhe.heat_id = ${heatId}
		ORDER BY d.name
	`;
	return rows.map((row) => ({
		...row,
		ts_ms: toNumber(row.ts_ms),
		dnf_time_ms: toNumber(row.dnf_time_ms)
	}));
}

export async function createHeat(
	tx: Sql,
	eventId: number,
	requiredLaps: number,
	driverIds: number[]
): Promise<HeatSummary> {
	const [heat] = await tx<Heat[]>`
		INSERT INTO rallycross_heats (event_id, number, required_laps)
		SELECT ${eventId}::int, COALESCE(MAX(number), 0) + 1, ${requiredLaps}::int
		FROM rallycross_heats WHERE event_id = ${eventId}
		RETURNING id, number, required_laps, started_at, closed_at
	`;
	await tx`
		INSERT INTO rallycross_heat_entries (heat_id, driver_id)
		SELECT ${heat.id}::int, unnest(${[...new Set(driverIds)]}::int[])
	`;
	return { ...heat, drivers: (await fetchDriversByHeat([heat.id], tx)).get(heat.id) ?? [] };
}

export async function deleteHeat(tx: Sql, heatId: number): Promise<void> {
	await tx`DELETE FROM rallycross_heats WHERE id = ${heatId}`;
}
