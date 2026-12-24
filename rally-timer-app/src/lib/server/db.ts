import postgres from 'postgres';
import { env } from '$env/dynamic/private';

export type Sql = ReturnType<typeof postgres>;

declare global {
	var __pgSql__: Sql | undefined;
}

function getSql(): Sql {
	if (!globalThis.__pgSql__) {
		if (!env.DATABASE_URL) {
			throw new Error('DATABASE_URL environment variable is required');
		}
		globalThis.__pgSql__ = postgres(env.DATABASE_URL);
	}
	return globalThis.__pgSql__;
}

// Lazy proxy: importing this module (e.g. during SvelteKit's build-time route
// analysis) must not require a database connection, but the first actual query
// fails fast with a clear error when DATABASE_URL is missing.
export const sql: Sql = new Proxy((() => {}) as unknown as Sql, {
	apply(_target, thisArg, args) {
		return Reflect.apply(getSql() as unknown as (...a: unknown[]) => unknown, thisArg, args);
	},
	get(_target, prop) {
		const real = getSql();
		const value = Reflect.get(real as object, prop, real);
		return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(real) : value;
	}
});

/** Throws when the database can't be reached. */
export async function pingDatabase(): Promise<void> {
	await sql`SELECT 1`;
}
