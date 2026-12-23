import { filterTimestampsByCooldown } from '$lib/domain/common/passes';

/**
 * Marks which of a driver's passes in a heat count: those that survive the
 * cooldown, until the required number of laps is reached.
 */
export function markCountedPasses(
	timestamps: number[],
	requiredLaps: number,
	cooldownMs: number
): { timestamp: number; counted: boolean }[] {
	const counted = new Set(
		filterTimestampsByCooldown(timestamps, cooldownMs).slice(0, requiredLaps)
	);
	return timestamps.map((timestamp) => ({ timestamp, counted: counted.has(timestamp) }));
}
