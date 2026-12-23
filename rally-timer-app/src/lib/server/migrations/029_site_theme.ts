import type { Sql } from '$lib/server/db';

// Site-wide seasonal theme, toggled by an admin. 'default' is the original look.
export async function runMigration(sql: Sql) {
	await sql.unsafe(`
		ALTER TABLE settings ADD COLUMN IF NOT EXISTS theme TEXT NOT NULL DEFAULT 'default';
		ALTER TABLE settings DROP CONSTRAINT IF EXISTS settings_theme_check;
		ALTER TABLE settings ADD CONSTRAINT settings_theme_check CHECK (theme IN ('default', 'christmas'));
	`);
}
