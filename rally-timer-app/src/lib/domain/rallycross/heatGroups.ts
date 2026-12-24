import type { HeatCandidate } from './heatCandidates';
import { compareBestTotals } from './standingsRules';

/**
 * Suggested line-ups for the next heat: drivers of the same class together,
 * those with the fewest heats first, then by best total.
 */
export function suggestNextHeatGroups(candidates: HeatCandidate[], maxPerHeat: number): number[][] {
	const sorted = [...candidates].sort(
		(a, b) =>
			a.class_name.localeCompare(b.class_name) ||
			a.heat_count - b.heat_count ||
			compareBestTotals(a, b)
	);
	const groups: number[][] = [];
	for (let i = 0; i < sorted.length; i += maxPerHeat) {
		groups.push(sorted.slice(i, i + maxPerHeat).map((candidate) => candidate.driver_id));
	}
	return groups;
}
