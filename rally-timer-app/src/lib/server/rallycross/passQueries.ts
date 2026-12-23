import { sql, type Sql } from '$lib/server/db';

export type PassWindow = {
	eventId: number;
	/** Only passes of these transponders. */
	tags: string[];
	fromMs: number;
	/** Inclusive; null while the heat is running. */
	untilMs: number | null;
};

/** Timestamps of the gate passes captured for the event, by transponder, in time order. */
export async function fetchPassesByTag(
	{ eventId, tags, fromMs, untilMs }: PassWindow,
	tx: Sql = sql
): Promise<Map<string, number[]>> {
	const passes = await tx<{ tag: string; timestamp: number }[]>`
		SELECT ge.tag, ge.timestamp
		FROM gate_events ge
		JOIN gate_event_events gee ON gee.gate_event_id = ge.id
		WHERE gee.event_id = ${eventId}
		  AND ge.tag = ANY(${tags})
		  AND ge.timestamp >= ${fromMs}
		  AND ge.timestamp <= ${untilMs ?? Number.MAX_SAFE_INTEGER}
		ORDER BY ge.timestamp
	`;
	return new Map(
		[...Map.groupBy(passes, (pass) => pass.tag)].map(([tag, own]) => [
			tag,
			own.map((pass) => Number(pass.timestamp))
		])
	);
}
