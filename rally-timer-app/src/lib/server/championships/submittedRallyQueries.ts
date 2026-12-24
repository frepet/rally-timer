import type {
	SubmittedDriverRating,
	SubmittedRallyDetail,
	SubmittedResult
} from '$lib/contracts/submittedRallies';
import type { ChampionshipEvent } from '$lib/domain/championships/championshipEvents';
import { compareTrainingResults, type TrainingDriverResult } from '$lib/domain/training/training';
import { toNumber } from '$lib/server/bigint';
import { sql, type Sql } from '$lib/server/db';

export async function listSubmittedRallies(): Promise<ChampionshipEvent[]> {
	const rows = await sql<ChampionshipEvent[]>`
		SELECT id, name, submitted_at, event_type FROM submitted_rallies ORDER BY submitted_at DESC
	`;
	return rows.map((row) => ({ ...row, submitted_at: Number(row.submitted_at) }));
}

async function fetchResults(rallyId: string): Promise<SubmittedResult[]> {
	const rows = await sql<SubmittedResult[]>`
		SELECT driver_uuid, driver_name, class_id, class_name, stage_name, stage_order,
		       elapsed_ms, best_lap_ms, dnf, synthetic, heat_position, lap_times_ms
		FROM rally_results
		WHERE rally_id = ${rallyId}
		ORDER BY driver_name, stage_name
	`;
	return rows.map((row) => ({
		...row,
		elapsed_ms: toNumber(row.elapsed_ms),
		best_lap_ms: toNumber(row.best_lap_ms)
	}));
}

async function fetchDriverRatings(rallyId: string): Promise<SubmittedDriverRating[]> {
	return sql<SubmittedDriverRating[]>`
		SELECT DISTINCT rdr.driver_uuid::text, rr.driver_name, rdr.rating_before, rdr.rating_after
		FROM rally_driver_ratings rdr
		JOIN rally_results rr ON rr.rally_id = rdr.rally_id AND rr.driver_uuid = rdr.driver_uuid
		WHERE rdr.rally_id = ${rallyId}
	`;
}

async function fetchTrainingResults(rallyId: string): Promise<TrainingDriverResult[]> {
	const rows = await sql<TrainingDriverResult[]>`
		SELECT driver_id, driver_name, class_id, class_name, tag, lap_count,
		       best_lap_ms, median_lap_ms, last_lap_ms, last_pass_ms, laps
		FROM submitted_training_results
		WHERE rally_id = ${rallyId}
	`;
	const results = rows.map((row) => ({
		...row,
		best_lap_ms: toNumber(row.best_lap_ms),
		median_lap_ms: toNumber(row.median_lap_ms),
		last_lap_ms: toNumber(row.last_lap_ms),
		last_pass_ms: toNumber(row.last_pass_ms)
	}));
	return results.sort(compareTrainingResults);
}

/** Null when there is no such submission. */
export async function fetchSubmittedRally(id: string): Promise<SubmittedRallyDetail | null> {
	const [rally] = await sql<ChampionshipEvent[]>`
		SELECT id, name, submitted_at, event_type FROM submitted_rallies WHERE id = ${id}
	`;
	if (!rally) return null;
	const [championships, results, driver_ratings, training_results] = await Promise.all([
		sql<{ id: string; name: string }[]>`
			SELECT c.id, c.name
			FROM championship_rallies cr
			JOIN championships c ON c.id = cr.championship_id
			WHERE cr.rally_id = ${id}
			ORDER BY c.name
		`,
		fetchResults(id),
		fetchDriverRatings(id),
		fetchTrainingResults(id)
	]);
	return {
		...rally,
		submitted_at: Number(rally.submitted_at),
		championships,
		results,
		driver_ratings,
		training_results
	};
}

/** Renames the submission and the event it came from; false when there is no such submission. */
export async function renameSubmittedRally(tx: Sql, id: string, name: string): Promise<boolean> {
	const [row] = await tx<{ event_id: number | null }[]>`
		UPDATE submitted_rallies SET name = ${name} WHERE id = ${id} RETURNING event_id
	`;
	if (!row) return false;
	if (row.event_id !== null) await tx`UPDATE events SET name = ${name} WHERE id = ${row.event_id}`;
	return true;
}

/** Returns whether there was such a submission. */
export async function deleteSubmittedRally(id: string): Promise<boolean> {
	const deleted = await sql`DELETE FROM submitted_rallies WHERE id = ${id}`;
	return deleted.count > 0;
}
