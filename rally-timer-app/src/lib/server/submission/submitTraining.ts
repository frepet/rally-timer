import { error } from '@sveltejs/kit';

import { sum } from '$lib/domain/common/stats';
import { trainingSubmissionError } from '$lib/domain/events/eventRules';
import { buildTrainingLeaderboard } from '$lib/domain/training/training';
import {
	fetchTrainingConfig,
	fetchTrainingDriverInputs
} from '$lib/server/training/trainingQueries';

import type { SaveResults, SubmissionContext } from './submitEvent';

/** Training gives no points and changes no ratings; only the laps are kept. */
export async function prepareTrainingSubmission({
	tx,
	appEvent,
	gateAssigned
}: SubmissionContext): Promise<SaveResults> {
	const config = await fetchTrainingConfig(appEvent.id, tx);
	const inputs = await fetchTrainingDriverInputs(config, appEvent.id, tx);
	const results = buildTrainingLeaderboard(inputs, config.cooldown_ms);
	const lapCount = sum(results.map((result) => result.lap_count));
	const reason = trainingSubmissionError(appEvent, gateAssigned, lapCount);
	if (reason) throw error(409, reason);

	return async (submissionId) => {
		for (const driver of results) {
			await tx`
				INSERT INTO submitted_training_results (
					rally_id, driver_id, driver_name, class_id, class_name, tag,
					lap_count, best_lap_ms, median_lap_ms, last_lap_ms, last_pass_ms, laps
				) VALUES (
					${submissionId}, ${driver.driver_id}, ${driver.driver_name},
					${driver.class_id}, ${driver.class_name}, ${driver.tag}, ${driver.lap_count},
					${driver.best_lap_ms}, ${driver.median_lap_ms}, ${driver.last_lap_ms},
					${driver.last_pass_ms}, ${tx.json(driver.laps)}
				)
			`;
		}
	};
}
