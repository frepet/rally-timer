import type { Sql } from '$lib/server/db';

export async function runMigration(sql: Sql) {
	await sql.unsafe(`
		CREATE TABLE IF NOT EXISTS pages (
			slug TEXT PRIMARY KEY,
			content TEXT NOT NULL,
			updated_at BIGINT NOT NULL DEFAULT 0
		);
	`);

	await sql.unsafe(`
		INSERT INTO pages (slug, content) VALUES
			('rules', '# Rules'),
			('about', '# About'),
			('title', 'Rally')
		ON CONFLICT (slug) DO NOTHING;
	`);
}
