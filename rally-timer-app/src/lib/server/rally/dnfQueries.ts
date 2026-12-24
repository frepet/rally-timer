import type { MissingDnfsResponse } from '$lib/contracts/rally';
import {
	dnfPlaceholders,
	type RealFinish,
	type StageStarter
} from '$lib/domain/rally/dnfPenalties';
import { findMissingStarts, type StartPair } from '$lib/domain/rally/missingStarts';
import type { Sql } from '$lib/server/db';

import { insertStarts } from './timingRecords';

/**
 * Gives starters of the stage without a real finish a placeholder one, marked
 * DNF, and returns how many were added. `onlyDrivers` limits who can get one.
 */
export async function addDnfPlaceholders(
	tx: Sql,
	stageId: number,
	onlyDrivers?: ReadonlySet<number>
): Promise<number> {
	const starts = await tx<StageStarter[]>`
		SELECT se.driver_id, se.ts_ms, d.tag, d.class_id
		FROM start_events se
		JOIN drivers d ON d.id = se.driver_id
		WHERE se.stage_id = ${stageId}
	`;
	const finishes = await tx<RealFinish[]>`
		SELECT timestamp, tag FROM finish_events WHERE stage_id = ${stageId} AND dnf = false
	`;
	const placeholders = dnfPlaceholders(
		starts.map((start) => ({ ...start, ts_ms: Number(start.ts_ms) })),
		finishes.map((finish) => ({ ...finish, timestamp: Number(finish.timestamp) }))
	).filter(({ driver_id }) => onlyDrivers === undefined || onlyDrivers.has(driver_id));

	let added = 0;
	for (const { tag, timestamp } of placeholders) {
		// A driver has at most one placeholder per stage, so repeating this is safe.
		const inserted = await tx`
			INSERT INTO finish_events (stage_id, timestamp, tag, dnf)
			VALUES (${stageId}, ${timestamp}, ${tag}, true)
			ON CONFLICT (stage_id, tag) WHERE dnf DO NOTHING
			RETURNING id
		`;
		added += inserted.length;
	}
	return added;
}

/**
 * Sets the placeholder of a driver whose starts were corrected again: its time
 * is measured from their latest start. Does nothing for a driver without one.
 */
export async function renewDnfPlaceholder(
	tx: Sql,
	{ stage_id, driver_id }: StartPair
): Promise<void> {
	const removed = await tx`
		DELETE FROM finish_events
		WHERE stage_id = ${stage_id} AND dnf AND tag = (SELECT tag FROM drivers WHERE id = ${driver_id})
	`;
	if (removed.count > 0) await addDnfPlaceholders(tx, stage_id, new Set([driver_id]));
}

/** Enters every driver who started somewhere on the stages they missed, as DNF. */
export async function addMissingDnfs(tx: Sql, eventId: number): Promise<MissingDnfsResponse> {
	const started = await tx<StartPair[]>`
		SELECT se.driver_id, se.stage_id FROM start_events se
		JOIN stages s ON s.id = se.stage_id AND s.event_id = ${eventId}
	`;
	const missing = findMissingStarts(started);
	if (missing.length === 0) return { startsAdded: 0, dnfsAdded: 0 };

	// The stage time is the distance from start to placeholder, so when the
	// start is set does not matter.
	const now = Date.now();
	await insertStarts(
		tx,
		missing.map((start) => ({ ...start, ts_ms: now }))
	);

	let dnfsAdded = 0;
	for (const [stageId, starts] of Map.groupBy(missing, (start) => start.stage_id)) {
		const addedDrivers = new Set(starts.map((start) => start.driver_id));
		dnfsAdded += await addDnfPlaceholders(tx, stageId, addedDrivers);
	}
	return { startsAdded: missing.length, dnfsAdded };
}

/** Turns a placeholder into a finish at the given time, marked as synthetic. */
export async function replaceDnf(tx: Sql, finishId: number, timestamp: number): Promise<void> {
	await tx`
		UPDATE finish_events SET timestamp = ${timestamp}, dnf = false, synthetic = true
		WHERE id = ${finishId}
	`;
}
