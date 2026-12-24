import type { Championship, ChampionshipDetail } from '$lib/contracts/championships';
import type { ChampionshipEvent } from '$lib/domain/championships/championshipEvents';
import type { ChampionshipResultRow } from '$lib/domain/championships/championshipRanking';
import { toNumber } from '$lib/server/bigint';
import { sql } from '$lib/server/db';
import { refuseDuplicate } from '$lib/server/pgErrors';
import { SETTINGS_ID } from '$lib/server/settings/settingsQueries';

const NAME_TAKEN = 'A championship with that name already exists';

export async function listChampionships(): Promise<Championship[]> {
	const rows = await sql<Championship[]>`
		SELECT c.id, c.name, c.created_at,
		       COALESCE(s.default_championship_id = c.id, false) AS is_default
		FROM championships c
		LEFT JOIN settings s ON s.id = ${SETTINGS_ID}
		ORDER BY c.created_at
	`;
	return rows.map((row) => ({ ...row, created_at: Number(row.created_at) }));
}

/** Null when there is no such championship. */
export async function fetchChampionship(id: string): Promise<ChampionshipDetail | null> {
	const [championship] = await sql<Omit<ChampionshipDetail, 'rallies'>[]>`
		SELECT id, name, created_at FROM championships WHERE id = ${id}
	`;
	if (!championship) return null;
	const rallies = await sql<ChampionshipEvent[]>`
		SELECT sr.id, sr.name, sr.submitted_at, sr.event_type
		FROM championship_rallies cr
		JOIN submitted_rallies sr ON sr.id = cr.rally_id
		WHERE cr.championship_id = ${id}
		ORDER BY sr.submitted_at
	`;
	return {
		...championship,
		created_at: Number(championship.created_at),
		rallies: rallies.map((rally) => ({ ...rally, submitted_at: Number(rally.submitted_at) }))
	};
}

export async function championshipExists(id: string): Promise<boolean> {
	const found = await sql`SELECT id FROM championships WHERE id = ${id}`;
	return found.length > 0;
}

export async function createChampionship(
	name: string
): Promise<Pick<Championship, 'id' | 'name' | 'created_at'>> {
	const [row] = await refuseDuplicate(
		NAME_TAKEN,
		() => sql<Championship[]>`
			INSERT INTO championships (name, created_at) VALUES (${name}, ${Date.now()})
			RETURNING id, name, created_at
		`
	);
	return { ...row, created_at: Number(row.created_at) };
}

/** Returns whether there was such a championship. */
export async function renameChampionship(id: string, name: string): Promise<boolean> {
	const updated = await refuseDuplicate(
		NAME_TAKEN,
		() => sql`UPDATE championships SET name = ${name} WHERE id = ${id}`
	);
	return updated.count > 0;
}

/** Returns whether there was such a championship. */
export async function deleteChampionship(id: string): Promise<boolean> {
	const deleted = await sql`DELETE FROM championships WHERE id = ${id}`;
	return deleted.count > 0;
}

/** Makes the championship the one shown first. */
export async function setDefaultChampionship(id: string): Promise<void> {
	await sql`UPDATE settings SET default_championship_id = ${id} WHERE id = ${SETTINGS_ID}`;
}

/** Shows no championship first, if it was this one. */
export async function clearDefaultChampionship(id: string): Promise<void> {
	await sql`
		UPDATE settings SET default_championship_id = NULL
		WHERE id = ${SETTINGS_ID} AND default_championship_id = ${id}
	`;
}

/** Returns whether the event was part of the championship. */
export async function removeFromChampionship(id: string, rallyId: string): Promise<boolean> {
	const removed = await sql`
		DELETE FROM championship_rallies WHERE championship_id = ${id} AND rally_id = ${rallyId}
	`;
	return removed.count > 0;
}

/** Every stage and heat result that counts in the championship, the oldest event first. */
export async function fetchChampionshipResults(id: string): Promise<ChampionshipResultRow[]> {
	const rows = await sql<ChampionshipResultRow[]>`
		SELECT
			rr.rally_id, sr.name AS rally_name, sr.event_type, rr.stage_name,
			rr.driver_uuid, rr.driver_name, rr.class_id, rr.class_name,
			rr.elapsed_ms, rr.best_lap_ms, rr.dnf, rr.heat_position,
			rr.lap_times_ms
		FROM rally_results rr
		JOIN championship_rallies cr ON cr.rally_id = rr.rally_id
		JOIN submitted_rallies sr    ON sr.id = rr.rally_id
		WHERE cr.championship_id = ${id}
		ORDER BY sr.submitted_at, sr.id
	`;
	return rows.map((row) => ({
		...row,
		elapsed_ms: toNumber(row.elapsed_ms),
		best_lap_ms: toNumber(row.best_lap_ms)
	}));
}
