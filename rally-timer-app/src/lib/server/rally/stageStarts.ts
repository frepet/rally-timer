import type { ScheduledStart, StageSchedule } from '$lib/contracts/rally';
import {
	computeStartOrder,
	nextClassBatch,
	type StartOrderDriver,
	type StartOrderEntry
} from '$lib/domain/rally/startOrder';
import { buildStartSchedule } from '$lib/domain/rally/startSchedule';
import { sql, type Sql } from '$lib/server/db';

import { fetchStageTimes } from './timingQueries';
import { insertStarts, type SavedStart } from './timingRecords';

/** Each driver's time so far, over the stages they have completed. */
async function fetchRallyTotals(eventId: number, tx: Sql): Promise<Map<number, number>> {
	const totals = new Map<number, number>();
	for (const { driver_id, elapsed_ms } of await fetchStageTimes(eventId, tx)) {
		if (elapsed_ms !== null) totals.set(driver_id, (totals.get(driver_id) ?? 0) + elapsed_ms);
	}
	return totals;
}

/** The participants without a start on the stage yet, in start order. */
export async function fetchStartOrder(
	stageId: number,
	eventId: number,
	tx: Sql = sql
): Promise<StartOrderEntry[]> {
	const [drivers, totals] = await Promise.all([
		tx<Omit<StartOrderDriver, 'total_ms'>[]>`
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
		fetchRallyTotals(eventId, tx)
	]);
	return computeStartOrder(
		drivers.map((driver) => ({ ...driver, total_ms: totals.get(driver.id) ?? null }))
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
	const removed = await tx`
		DELETE FROM start_events WHERE stage_id = ${stageId} AND ts_ms > ${Date.now()} RETURNING id
	`;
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
	return starts.map((start) => ({ ...start, ts_ms: Number(start.ts_ms) }));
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
