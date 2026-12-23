import { BASE_RATING } from '$lib/domain/ratings/elo';
import type { Sql } from '$lib/server/db';

/** Applies the new ratings and remembers what they were before the submission. */
export async function saveRatings(
	tx: Sql,
	submissionId: string,
	before: Map<string, number>,
	after: Map<string, number>
): Promise<void> {
	for (const [driverUuid, rating] of after) {
		await tx`UPDATE drivers SET rating = ${rating} WHERE uuid = ${driverUuid}`;
		await tx`
			INSERT INTO rally_driver_ratings (rally_id, driver_uuid, rating_before, rating_after)
			VALUES (${submissionId}, ${driverUuid}, ${before.get(driverUuid) ?? BASE_RATING}, ${rating})
		`;
	}
}
