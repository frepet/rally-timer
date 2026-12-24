import { error } from '@sveltejs/kit';

import type { StageSummary } from '$lib/contracts/rally';
import { sql, type Sql } from '$lib/server/db';
import { releaseEventGates, releaseGate } from '$lib/server/gates/gateAssignments';
import { requireId } from '$lib/server/http/params';
import { refuseDuplicate } from '$lib/server/pgErrors';

export type SavedStage = { id: number; name: string };

const NAME_TAKEN = 'The rally already has a stage with that name';

export async function listStages(eventId: number): Promise<StageSummary[]> {
	return sql<StageSummary[]>`
		SELECT s.id, s.name, s.is_closed,
		       (SELECT COUNT(*)::int FROM start_events  WHERE stage_id = s.id)
		       + (SELECT COUNT(*)::int FROM finish_events WHERE stage_id = s.id) AS event_count
		FROM stages s
		WHERE s.event_id = ${eventId}
		ORDER BY s.id
	`;
}

export async function fetchStageName(stageId: number): Promise<string> {
	const [stage] = await sql<SavedStage[]>`SELECT id, name FROM stages WHERE id = ${stageId}`;
	if (!stage) throw error(404, 'Stage not found');
	return stage.name;
}

export type StagePage = { stageId: number; stageName: string };

/** What the pages of one stage start from; the id is a part of the URL. */
export async function loadStagePage(stageIdParam: string): Promise<StagePage> {
	const stageId = requireId(stageIdParam);
	return { stageId, stageName: await fetchStageName(stageId) };
}

export async function createStage(tx: Sql, eventId: number, name: string): Promise<SavedStage> {
	const [row] = await refuseDuplicate(
		NAME_TAKEN,
		() => tx<SavedStage[]>`
			INSERT INTO stages (name, event_id) VALUES (${name}, ${eventId}) RETURNING id, name
		`
	);
	return row;
}

export async function renameStage(tx: Sql, stageId: number, name: string): Promise<SavedStage> {
	const [row] = await refuseDuplicate(
		NAME_TAKEN,
		() => tx<SavedStage[]>`
			UPDATE stages SET name = ${name} WHERE id = ${stageId} RETURNING id, name
		`
	);
	return row;
}

/** The gates that time the stage. */
export async function fetchStageGateIds(tx: Sql, stageId: number): Promise<string[]> {
	const gates = await tx<{ id: string }[]>`SELECT id FROM gates WHERE stage_id = ${stageId}`;
	return gates.map((gate) => gate.id);
}

export async function deleteStage(tx: Sql, eventId: number, stageId: number): Promise<void> {
	for (const gateId of await fetchStageGateIds(tx, stageId)) await releaseGate(tx, gateId, eventId);
	await tx`DELETE FROM stages WHERE id = ${stageId}`;
}

/** Removes every stage of the event with its times; participants stay. */
export async function clearRally(tx: Sql, eventId: number): Promise<void> {
	await releaseEventGates(tx, eventId);
	await tx`DELETE FROM stages WHERE event_id = ${eventId}`;
}

/** Whether each stage of the event is closed. */
export async function fetchClosedStages(tx: Sql, eventId: number): Promise<boolean[]> {
	const stages = await tx<{ closed: boolean }[]>`
		SELECT is_closed AS closed FROM stages WHERE event_id = ${eventId}
	`;
	return stages.map((stage) => stage.closed);
}
