import type { MissingDnfsResponse } from '$lib/contracts/rally';
import { estimateDnfTime, type StageResult } from '$lib/domain/rally/dnfEstimation';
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

/** The time the driver would likely have set on the stage; null without enough results. */
export async function estimateStageTime(
	tx: Sql,
	eventId: number,
	stageId: number,
	driverTag: string
): Promise<number | null> {
	const results = await tx<StageResult[]>`
		SELECT fe.tag AS driver_tag, fe.stage_id, (fe.timestamp - se.ts_ms) AS elapsed_ms
		FROM finish_events fe
		JOIN stages s ON s.id = fe.stage_id AND s.event_id = ${eventId}
		JOIN drivers d ON d.tag = fe.tag
		JOIN start_events se ON se.stage_id = fe.stage_id AND se.driver_id = d.id
		WHERE fe.dnf = false
	`;
	return estimateDnfTime(
		driverTag,
		stageId,
		results.map((result) => ({ ...result, elapsed_ms: Number(result.elapsed_ms) }))
	);
}

/**
 * Turns the driver's DNF into a finish with the given stage time, marked as
 * synthetic. Returns the finish's new timestamp; null when there is no DNF.
 */
export async function replaceDnf(
	tx: Sql,
	stageId: number,
	driverTag: string,
	elapsedMs: number
): Promise<number | null> {
	const [dnf] = await tx<{ id: number; start_ms: number }[]>`
		SELECT fe.id, se.ts_ms AS start_ms
		FROM finish_events fe
		JOIN drivers d ON d.tag = fe.tag
		JOIN start_events se ON se.stage_id = fe.stage_id AND se.driver_id = d.id
		WHERE fe.stage_id = ${stageId} AND fe.tag = ${driverTag} AND fe.dnf = true
		LIMIT 1
	`;
	if (!dnf) return null;
	const timestamp = Number(dnf.start_ms) + elapsedMs;
	await tx`
		UPDATE finish_events SET timestamp = ${timestamp}, dnf = false, synthetic = true
		WHERE id = ${dnf.id}
	`;
	return timestamp;
}
