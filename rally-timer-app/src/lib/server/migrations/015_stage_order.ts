import type { Sql } from '$lib/server/db';

export async function runMigration(sql: Sql) {
	await sql.unsafe(`
		ALTER TABLE rally_results ADD COLUMN IF NOT EXISTS stage_order INTEGER NOT NULL DEFAULT 0;
	`);
}
