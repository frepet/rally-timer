import { positionToPoints } from '$lib/domain/common/scoring';

import { type ChampionshipResultRow, rankChampionshipResults } from './championshipRanking';
import { calculateStandings, type DriverStanding } from './standings';

/** The standings of a championship from the submitted results of its events. */
export function buildChampionshipStandings(rows: ChampionshipResultRow[]): DriverStanding[] {
	const ranked = rankChampionshipResults(rows).map((result) => ({
		...result,
		// The total of a driver who did not finish includes penalties, so it is not shown.
		total_ms: result.is_dnf ? null : result.total_ms
	}));
	return calculateStandings(ranked, positionToPoints);
}
