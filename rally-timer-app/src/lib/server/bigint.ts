/**
 * PostgreSQL's BIGINT, the type of every timestamp column, arrives as text.
 * Queries convert it before the row leaves the server modules.
 */
export function toNumber(value: number | string | null): number | null {
	return value === null ? null : Number(value);
}
