import { error } from '@sveltejs/kit';

import { eventSubmissionError } from '$lib/domain/events/eventRules';
import { buildRallycrossSubmission } from '$lib/domain/rallycross/submission';
import { computeRallycrossRatings } from '$lib/domain/ratings/rallycrossRatings';
import { fetchRatings } from '$lib/server/drivers/driverQueries';
import { fetchRallycrossConfig } from '$lib/server/rallycross/configQueries';
import { fetchHeats } from '$lib/server/rallycross/heatQueries';
import { fetchClosedHeatResults } from '$lib/server/rallycross/heatResultQueries';

import { saveRatings } from './ratings';
import type { SaveResults, SubmissionContext } from './submitEvent';

export async function prepareRallycrossSubmission({
	tx,
	appEvent,
	gateAssigned
}: SubmissionContext): Promise<SaveResults> {
	const heats = await fetchHeats(appEvent.id, tx);
	const reason = eventSubmissionError(
		appEvent,
		heats.map((heat) => heat.closed_at !== null),
		gateAssigned
	);
	if (reason) throw error(409, reason);

	const { cooldown_ms } = await fetchRallycrossConfig(appEvent.id, tx);
	const results = await fetchClosedHeatResults(appEvent.id, cooldown_ms, tx);
	const submission = buildRallycrossSubmission(results);
	if (submission.length === 0) throw error(422, 'There are no finished results to submit');

	// Results come best first within each heat, so grouping keeps the finishing order.
	const heatRankings = [...Map.groupBy(results, (result) => result.heat_number)].map(
		([heat_number, own]) => ({ heat_number, ranked: own.map((result) => result.driver_uuid) })
	);
	const driverUuids = [...new Set(results.map((result) => result.driver_uuid))];
	const ratingsBefore = await fetchRatings(driverUuids, tx, { lock: true });
	const { finalRatings } = computeRallycrossRatings(heatRankings, ratingsBefore);

	return async (submissionId) => {
		const rows = submission.map((result) => ({ ...result, rally_id: submissionId }));
		await tx`INSERT INTO rally_results ${tx(rows)}`;
		await saveRatings(tx, submissionId, ratingsBefore, finalRatings);
	};
}
