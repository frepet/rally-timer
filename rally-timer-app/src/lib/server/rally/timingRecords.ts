import { error } from '@sveltejs/kit';

import type { Sql } from '$lib/server/db';
import { requireMutableStageEvent } from '$lib/server/events/eventContext';
import { assertEventSelection } from '$lib/server/events/eventSelection';
import type { FinishUpdate } from '$lib/server/schemas/rally';

// Single start and finish records, for corrections by an admin.

export type NewStart = { stage_id: number; driver_id: number; ts_ms: number };
export type SavedStart = NewStart & { id: number };
export type SavedFinish = {
	id: number;
	stage_id: number;
	timestamp: number;
	tag: string;
	penalty_ms: number;
	dnf: boolean;
};

const START_EVENTS = 'start_events';
const FINISH_EVENTS = 'finish_events';

/** Locks the event a record belongs to for a change, or refuses. */
async function lockRecord(tx: Sql, table: string, id: number, url: URL): Promise<void> {
	const [record] = await tx<{ stage_id: number }[]>`
		SELECT stage_id FROM ${tx(table)} WHERE id = ${id}
	`;
	if (!record) throw error(404, 'Timing record not found');
	const event = await requireMutableStageEvent(record.stage_id, tx);
	assertEventSelection(url, event.id);
}

export const lockStart = (tx: Sql, id: number, url: URL): Promise<void> =>
	lockRecord(tx, START_EVENTS, id, url);
export const lockFinish = (tx: Sql, id: number, url: URL): Promise<void> =>
	lockRecord(tx, FINISH_EVENTS, id, url);

const savedStart = (row: SavedStart): SavedStart => ({ ...row, ts_ms: Number(row.ts_ms) });
const savedFinish = (row: SavedFinish): SavedFinish => ({
	...row,
	timestamp: Number(row.timestamp),
	penalty_ms: Number(row.penalty_ms)
});

export async function insertStarts(tx: Sql, starts: NewStart[]): Promise<SavedStart[]> {
	const rows = await tx<SavedStart[]>`
		INSERT INTO start_events ${tx(starts, 'stage_id', 'driver_id', 'ts_ms')}
		RETURNING id, stage_id, driver_id, ts_ms
	`;
	return rows.map(savedStart);
}

export async function moveStart(tx: Sql, id: number, timestamp: number): Promise<SavedStart> {
	const [row] = await tx<SavedStart[]>`
		UPDATE start_events SET ts_ms = ${timestamp} WHERE id = ${id}
		RETURNING id, stage_id, driver_id, ts_ms
	`;
	return savedStart(row);
}

export async function deleteStart(tx: Sql, id: number): Promise<NewStart> {
	const [row] = await tx<NewStart[]>`
		DELETE FROM start_events WHERE id = ${id} RETURNING stage_id, driver_id, ts_ms
	`;
	return { ...row, ts_ms: Number(row.ts_ms) };
}

export async function updateFinish(
	tx: Sql,
	id: number,
	update: FinishUpdate
): Promise<SavedFinish> {
	const [row] = await tx<SavedFinish[]>`
		UPDATE finish_events SET
			timestamp  = COALESCE(${update.timestamp ?? null}, timestamp),
			penalty_ms = COALESCE(${update.penalty_ms ?? null}, penalty_ms)
		WHERE id = ${id}
		RETURNING id, stage_id, timestamp, tag, penalty_ms, dnf
	`;
	return savedFinish(row);
}

export async function deleteFinish(
	tx: Sql,
	id: number
): Promise<Pick<SavedFinish, 'stage_id' | 'tag'>> {
	const [row] = await tx<Pick<SavedFinish, 'stage_id' | 'tag'>[]>`
		DELETE FROM finish_events WHERE id = ${id} RETURNING stage_id, tag
	`;
	return row;
}
