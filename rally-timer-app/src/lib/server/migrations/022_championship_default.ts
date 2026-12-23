import type { Sql } from '$lib/server/db';

export async function runMigration(sql: Sql) {
	await sql.unsafe(`
		ALTER TABLE settings
			ADD COLUMN IF NOT EXISTS default_championship_id UUID
				REFERENCES championships(id) ON DELETE SET NULL;
	`);
}
