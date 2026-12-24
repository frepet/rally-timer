import { error } from '@sveltejs/kit';

import { eventSubmissionError } from '$lib/domain/events/eventRules';
import type { StageTimeResult } from '$lib/domain/rally/stageTimes';
import { buildSubmittedStages } from '$lib/domain/rally/submittedStages';
import { computeRallyRatings } from '$lib/domain/ratings/rallyRatings';
import { fetchRatings } from '$lib/server/drivers/driverQueries';
import { fetchClosedStages } from '$lib/server/rally/stageQueries';
import { fetchStageTimes } from '$lib/server/rally/timingQueries';

import { saveRatings } from './ratings';
import type { SaveResults, SubmissionContext } from './submitEvent';

type CompletedStageTime = StageTimeResult & { elapsed_ms: number };

export async function prepareRallySubmission({
	tx,
	appEvent,
	gateAssigned
}: SubmissionContext): Promise<SaveResults> {
	const closedStages = await fetchClosedStages(tx, appEvent.id);
	const reason = eventSubmissionError(appEvent, closedStages, gateAssigned);
	if (reason) throw error(409, reason);

	// Closing a stage gives everyone who started a time, a DNF one if need be. A
	// start scheduled after that has none, unless the stage is closed again.
	const stageTimes = (await fetchStageTimes(appEvent.id, tx)).filter(
		(result): result is CompletedStageTime => result.elapsed_ms !== null
	);
	const driverUuids = [...new Set(stageTimes.map((result) => result.driver_uuid))];
	const ratingsBefore = await fetchRatings(driverUuids, tx, { lock: true });
	const { finalRatings } = computeRallyRatings(buildSubmittedStages(stageTimes), ratingsBefore);

	return async (submissionId) => {
		if (stageTimes.length > 0) {
			// Results are a snapshot keyed by driver uuid; the driver row may go away.
			const rows = stageTimes.map(({ driver_id: _, ...result }) => ({
				...result,
				rally_id: submissionId
			}));
			await tx`INSERT INTO rally_results ${tx(rows)}`;
		}
		await saveRatings(tx, submissionId, ratingsBefore, finalRatings);
	};
}
