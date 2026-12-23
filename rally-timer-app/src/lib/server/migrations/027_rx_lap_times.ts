import type { Sql } from '$lib/server/db';

// Every lap a driver drove in a submitted rallycross heat, out lap first, so the
// results page can show lap counts and median laps after submission.
export async function runMigration(sql: Sql) {
	await sql.unsafe(`
		ALTER TABLE rally_results ADD COLUMN IF NOT EXISTS lap_times_ms INTEGER[];
	`);
}
