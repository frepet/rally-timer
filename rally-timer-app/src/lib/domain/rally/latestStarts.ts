/** The start that counts for each driver: a restart replaces earlier ones. Keeps the order. */
export function latestStarts<Start extends { driver_id: number; ts_ms: number }>(
	starts: Start[]
): Start[] {
	const latest = new Map<number, Start>();
	for (const start of starts) {
		const known = latest.get(start.driver_id);
		if (!known || start.ts_ms > known.ts_ms) latest.set(start.driver_id, start);
	}
	return starts.filter((start) => latest.get(start.driver_id) === start);
}
