import type { HeatResult } from './heat';
import { buildOverallLeaderboard } from './overallLeaderboard';

type Participant = { driver_id: number; driver_name: string; class_id: number; class_name: string };

/** Someone who can be put in the next heat, with what decides their place in the line-up. */
export type HeatCandidate = Participant & {
	best_total_ms: number | null;
	best_total_laps: number | null;
	heat_count: number;
};

/**
 * The event's participants: first those who have raced, in the order of the
 * standings, then the others in the order given. A driver who has raced but
 * since left the event is not a candidate.
 */
export function heatCandidates(
	participants: Participant[],
	results: HeatResult[]
): HeatCandidate[] {
	const standings = buildOverallLeaderboard(results);
	const rank = new Map(standings.map((standing, i) => [standing.driver_id, i]));
	const rankOf = ({ driver_id }: Participant): number => rank.get(driver_id) ?? standings.length;
	return [...participants]
		.sort((a, b) => rankOf(a) - rankOf(b))
		.map((participant) => {
			const standing = standings.at(rankOf(participant));
			return {
				...participant,
				best_total_ms: standing?.best_total_ms ?? null,
				best_total_laps: standing?.best_total_laps ?? null,
				heat_count: standing?.heat_results.length ?? 0
			};
		});
}
