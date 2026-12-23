import { MIGRATIONS } from './migrations';
import { inTransaction } from './transaction';

/** Advisory lock key shared by every replica; any constant works. */
const MIGRATION_LOCK_ID = 72727201;

export async function runMigrations(): Promise<void> {
	await inTransaction(async (tx) => {
		// Serialise across replicas: concurrent pods during a rolling deploy
		// must never run DDL at the same time. The transaction-scoped advisory
		// lock is released automatically when this transaction ends.
		await tx`SELECT pg_advisory_xact_lock(${MIGRATION_LOCK_ID})`;
		await tx.unsafe(`
			CREATE TABLE IF NOT EXISTS schema_migrations (
				name       TEXT   PRIMARY KEY,
				applied_at BIGINT NOT NULL
			)
		`);
		const rows = await tx<{ name: string }[]>`SELECT name FROM schema_migrations`;
		const applied = new Set(rows.map((r) => r.name));
		for (const [name, run] of MIGRATIONS) {
			if (applied.has(name)) continue;
			// Run the migration's DDL on the SAME locked transaction connection,
			// so it is both serialised by the advisory lock and atomic with the
			// schema_migrations insert that records it.
			await run(tx);
			await tx`INSERT INTO schema_migrations (name, applied_at) VALUES (${name}, ${Date.now()})`;
		}
	});
}
