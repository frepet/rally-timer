import { positionToPoints } from '$lib/domain/common/scoring';

/** The scoring rules shared by the live standings and those of a submitted event. */

export type BestTotal = { best_total_ms: number | null; best_total_laps: number | null };

/** More laps first, then faster time; no best total sorts last. */
export function compareBestTotals(a: BestTotal, b: BestTotal): number {
	if (a.best_total_ms === null || b.best_total_ms === null) {
		return (a.best_total_ms === null ? 1 : 0) - (b.best_total_ms === null ? 1 : 0);
	}
	const byLaps = (b.best_total_laps ?? 0) - (a.best_total_laps ?? 0);
	return byLaps !== 0 ? byLaps : a.best_total_ms - b.best_total_ms;
}

/**
 * Points for each row of a heat in finishing order, all classes together: the
 * winner gets one per starter, the next one less. A DNF gives none.
 */
export function heatPoints(ordered: { dnf: boolean }[]): number[] {
	return ordered.map((row, i) => (row.dnf ? 0 : positionToPoints(i + 1, ordered.length)));
}

type Standing = BestTotal & {
	total_points: number;
	/** The driver's best position in a heat, which also separates those who only have DNFs. */
	best_position: number;
	driver_name: string;
};

/** Event standings: heat points, then best heat total, then best position, then name. */
export function compareStandings(a: Standing, b: Standing): number {
	return (
		b.total_points - a.total_points ||
		compareBestTotals(a, b) ||
		a.best_position - b.best_position ||
		a.driver_name.localeCompare(b.driver_name)
	);
}
