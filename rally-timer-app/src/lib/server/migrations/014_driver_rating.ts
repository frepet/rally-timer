import type { Sql } from '$lib/server/db';

export async function runMigration(sql: Sql) {
	await sql.unsafe(`
			ALTER TABLE drivers ADD COLUMN IF NOT EXISTS rating INTEGER NOT NULL DEFAULT 1500;

			CREATE TABLE IF NOT EXISTS rally_driver_ratings (
				rally_id      UUID    NOT NULL REFERENCES submitted_rallies(id) ON DELETE CASCADE,
				driver_uuid   UUID    NOT NULL,
				rating_before INTEGER NOT NULL,
				rating_after  INTEGER NOT NULL,
				PRIMARY KEY (rally_id, driver_uuid)
			);

			CREATE INDEX IF NOT EXISTS rally_driver_ratings_driver_idx ON rally_driver_ratings(driver_uuid);
	`);
}
