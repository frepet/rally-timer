import type { StageCloseResponse } from '$lib/contracts/rally';
import type { Sql } from '$lib/server/db';
import { assignGate, releaseGate } from '$lib/server/gates/gateAssignments';

import { addDnfPlaceholders } from './dnfQueries';
import { fetchStageGateIds } from './stageQueries';

async function fetchNextOpenStageId(
	tx: Sql,
	eventId: number,
	stageId: number
): Promise<number | null> {
	const [next] = await tx<{ id: number }[]>`
		SELECT id FROM stages
		WHERE event_id = ${eventId} AND is_closed = false AND id > ${stageId}
		ORDER BY id LIMIT 1
	`;
	return next?.id ?? null;
}

/** Moves the gates on to the next open stage, unless it already has one. */
async function moveGatesToNextStage(
	tx: Sql,
	eventId: number,
	stageId: number,
	gateIds: string[]
): Promise<number | null> {
	if (gateIds.length === 0) return null;
	const nextStageId = await fetchNextOpenStageId(tx, eventId, stageId);
	if (nextStageId === null) return null;
	if ((await fetchStageGateIds(tx, nextStageId)).length > 0) return null;
	for (const gateId of gateIds) await assignGate(tx, gateId, eventId, nextStageId);
	return nextStageId;
}

/** Closes the stage: drivers still out become DNF and its gates move on. */
export async function closeStage(
	tx: Sql,
	eventId: number,
	stageId: number
): Promise<StageCloseResponse> {
	await tx`UPDATE stages SET is_closed = true WHERE id = ${stageId}`;
	const dnfCount = await addDnfPlaceholders(tx, stageId);
	const gateIds = await fetchStageGateIds(tx, stageId);
	for (const gateId of gateIds) await releaseGate(tx, gateId, eventId);
	return {
		dnfCount,
		gateMovedToStageId: await moveGatesToNextStage(tx, eventId, stageId, gateIds)
	};
}
