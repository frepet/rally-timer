import { error, json, type RequestEvent } from '@sveltejs/kit';

import type { AppEvent, SubmittableEventType } from '$lib/domain/events/events';
import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import type { Sql } from '$lib/server/db';
import { requireMutableEvent } from '$lib/server/events/eventContext';
import { hasAssignedGate } from '$lib/server/gates/gateAssignments';
import { readBody } from '$lib/server/http/body';
import { submissions } from '$lib/server/metrics/appMetrics';
import { submitEventSchema } from '$lib/server/schemas/championships';
import { inTransaction } from '$lib/server/transaction';

export type SubmissionContext = { tx: Sql; appEvent: AppEvent; gateAssigned: boolean };

/** Stores a snapshot of the event's results under the submission's id. */
export type SaveResults = (submissionId: string) => Promise<void>;

async function requireChampionships(tx: Sql, ids: string[]): Promise<void> {
	const found = await tx`SELECT id FROM championships WHERE id = ANY(${ids}::uuid[])`;
	if (found.length !== new Set(ids).size)
		throw error(400, 'One or more championship IDs are invalid');
}

async function createSubmission(
	tx: Sql,
	{ id, name, type }: AppEvent,
	championshipIds: string[]
): Promise<string> {
	const [submission] = await tx<{ id: string }[]>`
		INSERT INTO submitted_rallies (name, submitted_at, event_id, event_type)
		VALUES (${name}, ${Date.now()}, ${id}, ${type})
		RETURNING id
	`;
	for (const championshipId of new Set(championshipIds)) {
		await tx`
			INSERT INTO championship_rallies (championship_id, rally_id)
			VALUES (${championshipId}, ${submission.id})
		`;
	}
	return submission.id;
}

/**
 * Handles `POST` on the submit endpoint of an event type: snapshots the results
 * into the chosen championships and locks the event, all or nothing. `prepare`
 * computes the results, or refuses an event that is not ready by throwing.
 */
export async function submitEvent(
	event: RequestEvent,
	type: SubmittableEventType,
	prepare: (context: SubmissionContext) => Promise<SaveResults>
): Promise<Response> {
	await throwIfNotAdmin(event);
	const { championship_ids } = await readBody(event, submitEventSchema);

	const id = await inTransaction(async (tx) => {
		const appEvent = await requireMutableEvent(event.url, type, tx);
		const gateAssigned = await hasAssignedGate(tx, appEvent.id);
		const saveResults = await prepare({ tx, appEvent, gateAssigned });
		await requireChampionships(tx, championship_ids);
		const submissionId = await createSubmission(tx, appEvent, championship_ids);
		await saveResults(submissionId);
		await tx`UPDATE events SET is_locked = true WHERE id = ${appEvent.id}`;
		return submissionId;
	});
	submissions.inc({ type });
	return json({ id }, { status: 201 });
}
