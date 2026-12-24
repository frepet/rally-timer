import { error } from '@sveltejs/kit';

import { eventDeleteError, eventLockError, eventRenameError } from '$lib/domain/events/eventRules';
import type { AppEvent, EventType } from '$lib/domain/events/events';
import { sql, type Sql } from '$lib/server/db';
import { hasAssignedGate } from '$lib/server/gates/gateAssignments';
import type { EventUpdate } from '$lib/server/schemas/events';

import { lockEvent } from './eventContext';
import { toEvent } from './eventRow';
import { hasSettingsTable } from './settingsTables';

export async function listEvents(): Promise<AppEvent[]> {
	const events = await sql<AppEvent[]>`
		SELECT id, type, name, created_at, is_locked FROM events ORDER BY created_at DESC, id DESC
	`;
	return events.map(toEvent);
}

export async function createEvent(tx: Sql, name: string, type: EventType): Promise<AppEvent> {
	const [event] = await tx<AppEvent[]>`
		INSERT INTO events (name, type, created_at) VALUES (${name}, ${type}, ${Date.now()})
		RETURNING id, type, name, created_at, is_locked
	`;
	if (hasSettingsTable(type)) await tx`INSERT INTO ${tx(type)} (event_id) VALUES (${event.id})`;
	return toEvent(event);
}

export async function updateEvent(
	tx: Sql,
	eventId: number,
	update: EventUpdate
): Promise<AppEvent> {
	const current = await lockEvent(eventId, tx);
	const { name = current.name, is_locked = current.is_locked } = update;
	const refusal = update.name === undefined ? null : eventRenameError(current, is_locked);
	if (refusal) throw error(409, refusal);
	const reason = eventLockError(current, is_locked, await hasAssignedGate(tx, eventId));
	if (reason) throw error(400, reason);
	await tx`UPDATE events SET name = ${name}, is_locked = ${is_locked} WHERE id = ${eventId}`;
	return { ...current, name, is_locked };
}

export async function deleteEvent(tx: Sql, eventId: number): Promise<void> {
	const current = await lockEvent(eventId, tx);
	const reason = eventDeleteError(current, await hasAssignedGate(tx, eventId));
	if (reason) throw error(409, reason);
	await tx`DELETE FROM events WHERE id = ${eventId}`;
}
