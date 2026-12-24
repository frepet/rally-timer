import { error } from '@sveltejs/kit';

import type { EventDriver } from '$lib/contracts/events';
import { sql, type Sql } from '$lib/server/db';

export async function listParticipantIds(eventId: number): Promise<number[]> {
	const rows = await sql<{ driver_id: number }[]>`
		SELECT driver_id FROM event_participants WHERE event_id = ${eventId}
	`;
	return rows.map((row) => row.driver_id);
}

/** Every known driver, marked with whether they take part in the event. */
export async function listEventDrivers(eventId: number): Promise<EventDriver[]> {
	return sql<EventDriver[]>`
		SELECT d.id, d.name, d.tag, d.class_id, c.name AS class_name,
		       (p.driver_id IS NOT NULL) AS active
		FROM drivers d
		JOIN classes c ON c.id = d.class_id
		LEFT JOIN event_participants p ON p.driver_id = d.id AND p.event_id = ${eventId}
		ORDER BY d.name
	`;
}

/** Whether every one of the drivers takes part in the event. */
export async function areParticipants(
	tx: Sql,
	eventId: number,
	driverIds: number[]
): Promise<boolean> {
	const found = await tx`
		SELECT driver_id FROM event_participants
		WHERE event_id = ${eventId} AND driver_id = ANY(${driverIds})
	`;
	return found.length === new Set(driverIds).size;
}

/** Adds those who don't take part yet. */
export async function addParticipants(
	tx: Sql,
	eventId: number,
	driverIds: number[]
): Promise<void> {
	const ids = [...new Set(driverIds)];
	const known = await tx`SELECT id FROM drivers WHERE id = ANY(${ids})`;
	if (known.length !== ids.length) throw error(400, 'Unknown driver');
	await tx`
		INSERT INTO event_participants (event_id, driver_id)
		SELECT ${eventId}::int, unnest(${ids}::int[])
		ON CONFLICT DO NOTHING
	`;
}

/** Also takes the driver out of their relay team, through the foreign key. */
export async function removeParticipant(tx: Sql, eventId: number, driverId: number): Promise<void> {
	await tx`DELETE FROM event_participants WHERE event_id = ${eventId} AND driver_id = ${driverId}`;
}

/** Drivers who stay keep their rows, and with them their relay team. */
export async function setParticipants(
	tx: Sql,
	eventId: number,
	driverIds: number[]
): Promise<void> {
	await tx`
		DELETE FROM event_participants
		WHERE event_id = ${eventId} AND NOT (driver_id = ANY(${driverIds}))
	`;
	await addParticipants(tx, eventId, driverIds);
}
