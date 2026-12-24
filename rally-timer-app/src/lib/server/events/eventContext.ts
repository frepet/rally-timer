import { error } from '@sveltejs/kit';

import type { AppEvent, EventType } from '$lib/domain/events/events';
import { sql, type Sql } from '$lib/server/db';
import { databaseId } from '$lib/server/schemas/common';

import { toEvent } from './eventRow';

function requireEventId(id: number): void {
	if (!databaseId.safeParse(id).success) throw error(400, 'Invalid event id');
}

function requireFound(event: AppEvent | undefined): AppEvent {
	if (!event) throw error(404, 'Event not found');
	return toEvent(event);
}

function requireUnlocked(event: AppEvent): AppEvent {
	if (event.is_locked) throw error(409, 'Event is locked');
	return event;
}

export async function getEvent(id: number): Promise<AppEvent> {
	requireEventId(id);
	const [event] = await sql<AppEvent[]>`
		SELECT id, type, name, created_at, is_locked FROM events WHERE id = ${id}
	`;
	return requireFound(event);
}

/**
 * The event, with its row locked until the transaction ends. Whatever changes the
 * timing or settings of one event starts here, so that such changes and
 * submissions run one at a time. Not covered are:
 * - deleting a driver or class, which removes them from every event at once
 * - renaming a submission, which gives its event the same name
 * - a heat that closes by itself: it only ever goes from running to closed
 */
export async function lockEvent(id: number, tx: Sql): Promise<AppEvent> {
	requireEventId(id);
	const [event] = await tx<AppEvent[]>`
		SELECT id, type, name, created_at, is_locked FROM events WHERE id = ${id} FOR UPDATE
	`;
	return requireFound(event);
}

/** Locks the event and refuses if it is locked for editing, i.e. submitted. */
export async function lockMutableEvent(id: number, tx: Sql): Promise<AppEvent> {
	return requireUnlocked(await lockEvent(id, tx));
}

/** The id in `?event_id=`, not checked yet. */
export function selectedEventId(url: URL): number {
	return Number(url.searchParams.get('event_id'));
}

function requireType(event: AppEvent, type?: EventType): AppEvent {
	if (type && event.type !== type) throw error(400, `Expected a ${type} event`);
	return event;
}

/** The event named by `?event_id=`, for reading. */
export async function requireEvent(url: URL, type?: EventType): Promise<AppEvent> {
	return requireType(await getEvent(selectedEventId(url)), type);
}

/** The event named by `?event_id=`, locked for a change. */
export async function requireMutableEvent(url: URL, type: EventType, tx: Sql): Promise<AppEvent> {
	return requireUnlocked(requireType(await lockEvent(selectedEventId(url), tx), type));
}

export async function stageEventId(stageId: number, db: Sql): Promise<number> {
	const [stage] = await db<{ event_id: number }[]>`
		SELECT event_id FROM stages WHERE id = ${stageId}
	`;
	if (!stage) throw error(404, 'Stage not found');
	return stage.event_id;
}

async function heatEventId(heatId: number, db: Sql): Promise<number> {
	const [heat] = await db<{ event_id: number }[]>`
		SELECT event_id FROM rallycross_heats WHERE id = ${heatId}
	`;
	if (!heat) throw error(404, 'Heat not found');
	return heat.event_id;
}

export async function requireStageEvent(stageId: number): Promise<AppEvent> {
	return getEvent(await stageEventId(stageId, sql));
}

export async function requireMutableStageEvent(stageId: number, tx: Sql): Promise<AppEvent> {
	return lockMutableEvent(await stageEventId(stageId, tx), tx);
}

export async function requireHeatEvent(heatId: number): Promise<AppEvent> {
	return getEvent(await heatEventId(heatId, sql));
}

export async function requireMutableHeatEvent(heatId: number, tx: Sql): Promise<AppEvent> {
	return lockMutableEvent(await heatEventId(heatId, tx), tx);
}
