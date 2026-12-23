import type { Sql } from '$lib/server/db';

export async function runMigration(sql: Sql) {
	await sql.unsafe(`
		ALTER TABLE gates ADD COLUMN IF NOT EXISTS token TEXT;
	`);
}
