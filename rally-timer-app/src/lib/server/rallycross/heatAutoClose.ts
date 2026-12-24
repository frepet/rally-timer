import { heatCompletedAt } from '$lib/domain/rallycross/heatCompletion';
import { sql } from '$lib/server/db';

import { fetchActiveHeat } from './heatQueries';
import { fetchTimedEntries } from './heatResultQueries';

type TimedEvent = { event_id: number; cooldown_ms: number };

/** The rallycross events, still open for changes, that captured any of the passes. */
async function fetchEventsOfPasses(passIds: number[]): Promise<TimedEvent[]> {
	return sql<TimedEvent[]>`
		SELECT r.event_id, r.cooldown_ms
		FROM rallycross r JOIN events e ON e.id = r.event_id
		WHERE NOT e.is_locked AND EXISTS (
			SELECT 1 FROM gate_event_events gee
			WHERE gee.event_id = r.event_id AND gee.gate_event_id = ANY(${passIds})
		)
	`;
}

async function autoCloseHeat({ event_id, cooldown_ms }: TimedEvent): Promise<void> {
	const heat = await fetchActiveHeat(event_id);
	if (!heat) return;
	const entries = await fetchTimedEntries(heat, event_id);
	const completedAt = heatCompletedAt(entries, heat.required_laps, cooldown_ms);
	if (completedAt === null) return;
	await sql`
		UPDATE rallycross_heats SET closed_at = ${completedAt}
		WHERE id = ${heat.id} AND closed_at IS NULL
	`;
}

/**
 * Closes the running heat of every event that captured one of the new passes,
 * if its last driver has taken the chequered flag.
 *
 * The new passes only decide which events to look at. Completion is worked out
 * from all passes of the heat, so the closing time is right even if the pass
 * that completed it was stored earlier or arrives after later ones.
 */
export async function autoCloseHeats(newPasses: { id: number }[]): Promise<void> {
	for (const event of await fetchEventsOfPasses(newPasses.map((pass) => pass.id)))
		await autoCloseHeat(event);
}
