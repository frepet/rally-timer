import type { Sql } from '$lib/server/db';

export async function runMigration(sql: Sql) {
	await sql.unsafe(`
		ALTER TABLE gates DROP COLUMN IF EXISTS token;
	`);
}
