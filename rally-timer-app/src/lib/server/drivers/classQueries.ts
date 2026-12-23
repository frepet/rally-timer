import type { DriverClass } from '$lib/contracts/drivers';
import { sql } from '$lib/server/db';
import type { ClassUpdate } from '$lib/server/schemas/drivers';

export async function listClasses(): Promise<DriverClass[]> {
	return sql<DriverClass[]>`SELECT id, name, start_priority FROM classes ORDER BY name`;
}

export async function createClass(name: string, startPriority: number): Promise<DriverClass> {
	const [row] = await sql<DriverClass[]>`
		INSERT INTO classes (name, start_priority) VALUES (${name}, ${startPriority})
		RETURNING id, name, start_priority
	`;
	return row;
}

/** Null when there is no such class. */
export async function updateClass(id: number, update: ClassUpdate): Promise<DriverClass | null> {
	const [row] = await sql<DriverClass[]>`
		UPDATE classes SET
			name = ${update.name},
			start_priority = COALESCE(${update.start_priority ?? null}, start_priority)
		WHERE id = ${id}
		RETURNING id, name, start_priority
	`;
	return row ?? null;
}

/** Returns whether there was such a class. */
export async function deleteClass(id: number): Promise<boolean> {
	const deleted = await sql`DELETE FROM classes WHERE id = ${id}`;
	return deleted.count > 0;
}
