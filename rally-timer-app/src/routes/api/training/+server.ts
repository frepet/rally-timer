import { json, type RequestEvent } from '@sveltejs/kit';

import type { TrainingState } from '$lib/contracts/training';
import { buildTrainingLeaderboard } from '$lib/domain/training/training';
import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import {
	requireEvent,
	requireMutableEvent,
	selectedEventId
} from '$lib/server/events/eventContext';
import { releaseForMove } from '$lib/server/gates/gateMove';
import { fetchGateName } from '$lib/server/gates/gateQueries';
import { readBody } from '$lib/server/http/body';
import { trainingConfigSchema } from '$lib/server/schemas/training';
import {
	fetchTrainingConfig,
	fetchTrainingDriverInputs,
	restartTraining,
	updateTrainingConfig
} from '$lib/server/training/trainingQueries';
import { inTransaction } from '$lib/server/transaction';

export async function GET({ url }: RequestEvent): Promise<Response> {
	const { id } = await requireEvent(url, 'training');
	const config = await fetchTrainingConfig(id);
	const state: TrainingState = {
		...config,
		gate_name: await fetchGateName(config.gate_id),
		drivers: buildTrainingLeaderboard(
			await fetchTrainingDriverInputs(config, id),
			config.cooldown_ms
		)
	};
	return json(state);
}

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const { move_gate, ...update } = await readBody(event, trainingConfigSchema);
	const config = await inTransaction(async (tx) => {
		if (move_gate && update.gate_id)
			await releaseForMove(tx, update.gate_id, selectedEventId(event.url));
		const { id } = await requireMutableEvent(event.url, 'training', tx);
		await updateTrainingConfig(tx, id, update);
		return fetchTrainingConfig(id, tx);
	});
	return json({ updated: true, ...config });
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const startedAt = await inTransaction(async (tx) => {
		const { id } = await requireMutableEvent(event.url, 'training', tx);
		return restartTraining(tx, id);
	});
	return json({ cleared: true, started_at: startedAt });
}
