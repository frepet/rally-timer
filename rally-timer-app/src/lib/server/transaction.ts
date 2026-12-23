import { sql, type Sql } from './db';

/**
 * Runs `work` in one database transaction: it commits when `work` resolves and
 * rolls back when it throws. Every query inside must use the given `tx`.
 */
export async function inTransaction<T>(work: (tx: Sql) => Promise<T>): Promise<T> {
	// postgres.js types a transaction without its call signatures (via Omit<>),
	// although it is queried exactly like the pool.
	const result = await sql.begin((tx) => work(tx as unknown as Sql));
	return result as T;
}
