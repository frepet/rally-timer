import { error } from '@sveltejs/kit';

import { eventDeleteError, eventLockError } from '$lib/domain/events/eventRules';
import type { AppEvent, EventType } from '$lib/domain/events/events';
import { sql, type Sql } from '$lib/server/db';
import { hasAssignedGate } from '$lib/server/gates/gateAssignments';
import type { EventUpdate } from '$lib/server/schemas/events';

import { lockEvent } from './eventContext';

/** Event types with a settings row of their own, in a table named after the type. */
const CONFIGURED_TYPES: readonly EventType[] = ['rallycross', 'training', 'relay'];

const withNumbers = (event: AppEvent): AppEvent => ({
	...event,
	created_at: Number(event.created_at)
});

export async function listEvents(): Promise<AppEvent[]> {
	const events = await sql<AppEvent[]>`
		SELECT id, type, name, created_at, is_locked FROM events ORDER BY created_at DESC, id DESC
	`;
	return events.map(withNumbers);
}

export async function createEvent(tx: Sql, name: string, type: EventType): Promise<AppEvent> {
	const [event] = await tx<AppEvent[]>`
		INSERT INTO events (name, type, created_at) VALUES (${name}, ${type}, ${Date.now()})
		RETURNING id, type, name, created_at, is_locked
	`;
	if (CONFIGURED_TYPES.includes(type))
		await tx`INSERT INTO ${tx(type)} (event_id) VALUES (${event.id})`;
	return withNumbers(event);
}

export async function updateEvent(
	tx: Sql,
	eventId: number,
	update: EventUpdate
): Promise<AppEvent> {
	const current = await lockEvent(eventId, tx);
	const { name = current.name, is_locked = current.is_locked } = update;
	if (current.is_locked && update.name !== undefined && update.is_locked !== false)
		throw error(409, 'Unlock the event before editing');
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
