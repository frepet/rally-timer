/**
 * Drops double reads: sorts by time, keeps the first item, then every item at
 * least `cooldownMs` after the previously kept one.
 */
export function filterByCooldown<T>(
	items: T[],
	cooldownMs: number,
	timestampOf: (item: T) => number
): T[] {
	const kept: T[] = [];
	let lastKeptMs = Number.NEGATIVE_INFINITY;
	for (const item of [...items].sort((a, b) => timestampOf(a) - timestampOf(b))) {
		const timestamp = timestampOf(item);
		if (timestamp - lastKeptMs < cooldownMs) continue;
		kept.push(item);
		lastKeptMs = timestamp;
	}
	return kept;
}

/** `filterByCooldown` for bare timestamps. */
export function filterTimestampsByCooldown(timestamps: number[], cooldownMs: number): number[] {
	return filterByCooldown(timestamps, cooldownMs, (timestamp) => timestamp);
}
