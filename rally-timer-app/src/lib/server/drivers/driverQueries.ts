import type { Driver, SavedDriver } from '$lib/contracts/drivers';
import { sql, type Sql } from '$lib/server/db';
import { refuseDuplicate } from '$lib/server/pgErrors';
import type { DriverUpdate } from '$lib/server/schemas/drivers';

import { changeTag } from './tagChange';

const TAG_TAKEN = 'Another driver already has that tag';

export async function listDrivers(): Promise<Driver[]> {
	return sql<Driver[]>`
		SELECT d.id, d.name, d.class_id, d.tag, d.rating, c.name AS class_name
		FROM drivers d
		LEFT JOIN classes c ON c.id = d.class_id
		ORDER BY d.id
	`;
}

export async function createDriver(
	driver: Pick<SavedDriver, 'name' | 'class_id' | 'tag'>
): Promise<SavedDriver> {
	const [row] = await refuseDuplicate(
		TAG_TAKEN,
		() => sql<SavedDriver[]>`
			INSERT INTO drivers ${sql(driver, 'name', 'class_id', 'tag')}
			RETURNING id, name, class_id, tag
		`
	);
	return row;
}

/** Changes the given fields; null when there is no such driver. */
export async function updateDriver(
	tx: Sql,
	id: number,
	{ keep_times: keepTimes, ...update }: DriverUpdate
): Promise<SavedDriver | null> {
	const [current] = await tx<{ tag: string }[]>`SELECT tag FROM drivers WHERE id = ${id}`;
	if (!current) return null;
	const { tag: to = current.tag } = update;

	const save = async (): Promise<SavedDriver | null> => {
		const [row] = await refuseDuplicate(
			TAG_TAKEN,
			() => tx<SavedDriver[]>`
				UPDATE drivers SET
					name     = COALESCE(${update.name ?? null}, name),
					class_id = COALESCE(${update.class_id ?? null}, class_id),
					tag      = ${to}
				WHERE id = ${id}
				RETURNING id, name, class_id, tag
			`
		);
		return row ?? null;
	};
	return to === current.tag
		? save()
		: changeTag(tx, id, { from: current.tag, to, keepTimes }, save);
}

/** Returns whether there was such a driver. */
export async function deleteDriver(id: number): Promise<boolean> {
	const deleted = await sql`DELETE FROM drivers WHERE id = ${id}`;
	return deleted.count > 0;
}

/**
 * Current rating by driver uuid. Inside a transaction, `lock` keeps two
 * submissions from both applying their changes to the same rating.
 */
export async function fetchRatings(
	driverUuids: string[],
	tx: Sql = sql,
	{ lock = false } = {}
): Promise<Map<string, number>> {
	if (driverUuids.length === 0) return new Map();
	const rows = await tx<{ uuid: string; rating: number }[]>`
		SELECT uuid::text AS uuid, rating FROM drivers
		WHERE uuid = ANY(${driverUuids}::uuid[])
		ORDER BY uuid ${lock ? tx`FOR UPDATE` : tx``}
	`;
	return new Map(rows.map((row) => [row.uuid, Number(row.rating)]));
}
