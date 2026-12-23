/** PostgreSQL error codes the API translates into client errors. */
export const PG_UNIQUE_VIOLATION = '23505';
export const PG_FOREIGN_KEY_VIOLATION = '23503';

export function isPgError(e: unknown, code: string): boolean {
	return e instanceof Error && 'code' in e && e.code === code;
}
