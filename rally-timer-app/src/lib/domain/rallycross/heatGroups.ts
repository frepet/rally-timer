import type { OverallStanding } from './heat';
import { compareBestTotals } from './standingsRules';

/**
 * Suggested line-ups for the next heat: drivers of the same class together,
 * those with the fewest heats first, then by best total.
 */
export function suggestNextHeatGroups(
	standings: Pick<
		OverallStanding,
		'driver_id' | 'class_name' | 'heat_results' | 'best_total_ms' | 'best_total_laps'
	>[],
	maxPerHeat: number
): number[][] {
	const sorted = [...standings].sort(
		(a, b) =>
			a.class_name.localeCompare(b.class_name) ||
			a.heat_results.length - b.heat_results.length ||
			compareBestTotals(a, b)
	);
	const groups: number[][] = [];
	for (let i = 0; i < sorted.length; i += maxPerHeat) {
		groups.push(sorted.slice(i, i + maxPerHeat).map((s) => s.driver_id));
	}
	return groups;
}
