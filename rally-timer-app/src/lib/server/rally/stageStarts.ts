import { error } from '@sveltejs/kit';

import type { ScheduledStart, StageSchedule } from '$lib/contracts/rally';
import { latestStarts } from '$lib/domain/rally/latestStarts';
import {
	computeStartOrder,
	nextClassBatch,
	type StartOrderDriver,
	type StartOrderEntry
} from '$lib/domain/rally/startOrder';
import { buildStartSchedule } from '$lib/domain/rally/startSchedule';
import { startSequenceError } from '$lib/domain/rally/stageRules';
import { rallyProgress } from '$lib/domain/rally/stageTimes';
import { sql, type Sql } from '$lib/server/db';

import { renewDnfPlaceholder } from './dnfQueries';
import { fetchStageTimes } from './timingQueries';
import { insertStarts, type SavedStart } from './timingRecords';

/** The participants without a start on the stage yet, in start order. */
export async function fetchStartOrder(
	stageId: number,
	eventId: number,
	tx: Sql = sql
): Promise<StartOrderEntry[]> {
	const [drivers, stageTimes] = await Promise.all([
		tx<Omit<StartOrderDriver, 'progress'>[]>`
			SELECT
				d.id,
				d.name,
				d.tag            AS rfid_tag,
				d.class_id,
				d.rating,
				c.name           AS class_name,
				c.start_priority AS class_start_priority
			FROM drivers d
			JOIN classes c ON c.id = d.class_id
			JOIN event_participants ep ON ep.driver_id = d.id
			WHERE ep.event_id = ${eventId}
			  AND NOT EXISTS (
				SELECT 1 FROM start_events se
				WHERE se.driver_id = d.id AND se.stage_id = ${stageId}
			  )
		`,
		fetchStageTimes(eventId, tx)
	]);
	const progress = rallyProgress(stageTimes);
	return computeStartOrder(
		drivers.map((driver) => ({ ...driver, progress: progress.get(driver.id) ?? null }))
	);
}

export type StartOptions = { startAtMs: number; gapMs: number; wholeClass: boolean };

/**
 * Schedules the next class due to start and returns its starts; empty when
 * everyone has one. Classes run one at a time: the admin starts each of them.
 * Drivers who already have a start are never scheduled again, so starting
 * twice (or two admins at once) is safe.
 */
export async function scheduleNextClass(
	tx: Sql,
	stageId: number,
	eventId: number,
	{ startAtMs, gapMs, wholeClass }: StartOptions
): Promise<SavedStart[]> {
	const [stage] = await tx<{ is_closed: boolean }[]>`
		SELECT is_closed FROM stages WHERE id = ${stageId}
	`;
	const refusal = startSequenceError(stage);
	if (refusal) throw error(409, refusal);
	const batch = nextClassBatch(await fetchStartOrder(stageId, eventId, tx));
	if (batch.length === 0) return [];
	const starts = buildStartSchedule(batch, startAtMs, gapMs, wholeClass);
	return insertStarts(
		tx,
		starts.map((start) => ({ stage_id: stageId, ...start }))
	);
}

/**
 * Cancels the starts still ahead and returns how many. The drivers go back
 * into the start order; those whose time has passed keep their start.
 */
export async function cancelUpcomingStarts(tx: Sql, stageId: number): Promise<number> {
	const removed = await tx<{ driver_id: number }[]>`
		DELETE FROM start_events WHERE stage_id = ${stageId} AND ts_ms > ${Date.now()}
		RETURNING driver_id
	`;
	for (const driverId of new Set(removed.map((start) => start.driver_id)))
		await renewDnfPlaceholder(tx, stageId, driverId);
	return removed.length;
}

async function fetchScheduledStarts(stageId: number): Promise<ScheduledStart[]> {
	const starts = await sql<ScheduledStart[]>`
		SELECT se.driver_id, se.ts_ms, d.name, c.id AS class_id, c.name AS class_name
		FROM start_events se
		JOIN drivers d ON d.id = se.driver_id
		JOIN classes c ON c.id = d.class_id
		WHERE se.stage_id = ${stageId}
		ORDER BY se.ts_ms, d.name
	`;
	return latestStarts(starts.map((start) => ({ ...start, ts_ms: Number(start.ts_ms) })));
}

/** The sequence every start display renders, and a preview of who comes after it. */
export async function fetchStageSchedule(stageId: number, eventId: number): Promise<StageSchedule> {
	const [scheduled, startOrder] = await Promise.all([
		fetchScheduledStarts(stageId),
		fetchStartOrder(stageId, eventId)
	]);
	return {
		server_now_ms: Date.now(),
		scheduled,
		remaining: startOrder.map(({ id, name, class_id, class_name }) => ({
			driver_id: id,
			name,
			class_id,
			class_name
		}))
	};
}
