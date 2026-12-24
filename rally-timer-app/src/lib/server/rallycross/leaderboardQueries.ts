import type { HeatSuggestions } from '$lib/contracts/rallycross';
import type { OverallResult } from '$lib/domain/rallycross/heat';
import { heatCandidates } from '$lib/domain/rallycross/heatCandidates';
import { suggestNextHeatGroups } from '$lib/domain/rallycross/heatGroups';
import { buildOverallLeaderboard } from '$lib/domain/rallycross/overallLeaderboard';
import { sql } from '$lib/server/db';
import { fetchRatings } from '$lib/server/drivers/driverQueries';

import { fetchRallycrossConfig } from './configQueries';
import { fetchBegunHeatResults, fetchClosedHeatResults } from './heatResultQueries';

/**
 * Rating each driver had before this event: the stored "before" once the event is
 * submitted, otherwise their current rating (ratings only change on submission).
 * An event that was unlocked and submitted again shows its latest submission.
 */
async function fetchRatingsBefore(
	eventId: number,
	driverUuids: string[]
): Promise<Map<string, number>> {
	const current = await fetchRatings(driverUuids);
	const submitted = await sql<{ uuid: string; rating_before: number }[]>`
		SELECT rdr.driver_uuid::text AS uuid, rdr.rating_before
		FROM rally_driver_ratings rdr
		JOIN submitted_rallies sr ON sr.id = rdr.rally_id
		WHERE sr.event_id = ${eventId}
		ORDER BY sr.submitted_at
	`;
	return new Map([
		...current,
		...submitted.map((row): [string, number] => [row.uuid, Number(row.rating_before)])
	]);
}

/** Event standings over the closed heats. */
export async function fetchLeaderboard(eventId: number): Promise<OverallResult[]> {
	const { cooldown_ms } = await fetchRallycrossConfig(eventId);
	const results = await fetchClosedHeatResults(eventId, cooldown_ms);
	const uuids = new Map(results.map((result) => [result.driver_id, result.driver_uuid]));
	const ratings = await fetchRatingsBefore(eventId, [...uuids.values()]);
	return buildOverallLeaderboard(results).map((standing) => {
		const driver_uuid = uuids.get(standing.driver_id) ?? '';
		return { ...standing, driver_uuid, rating_before: ratings.get(driver_uuid) ?? null };
	});
}

/** Everyone who can be put in the next heat, and suggested line-ups from the results so far. */
export async function fetchHeatSuggestions(eventId: number): Promise<HeatSuggestions> {
	const { cooldown_ms, max_per_heat } = await fetchRallycrossConfig(eventId);
	const participants = await sql<
		{ driver_id: number; driver_name: string; class_id: number; class_name: string }[]
	>`
		SELECT d.id AS driver_id, d.name AS driver_name, d.class_id, c.name AS class_name
		FROM drivers d
		JOIN classes c ON c.id = d.class_id
		JOIN event_participants ep ON ep.driver_id = d.id AND ep.event_id = ${eventId}
		ORDER BY c.start_priority DESC, d.name
	`;
	const results = await fetchBegunHeatResults(eventId, cooldown_ms);
	const candidates = heatCandidates(participants, results);
	return { groups: suggestNextHeatGroups(candidates, max_per_heat), candidates };
}
