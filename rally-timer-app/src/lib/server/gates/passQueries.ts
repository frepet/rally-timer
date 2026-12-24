import { sql, type Sql } from '$lib/server/db';

export type PassWindow = {
	eventId: number;
	/** Only passes of these transponders. */
	tags: string[];
	fromMs: number;
	/** Inclusive; left out or null for no end. */
	untilMs?: number | null;
};

export type TagPass = { tag: string; timestamp: number };

/** The gate passes captured for the event, in time order. */
export async function fetchPasses(
	{ eventId, tags, fromMs, untilMs }: PassWindow,
	tx: Sql = sql
): Promise<TagPass[]> {
	if (tags.length === 0) return [];
	const passes = await tx<TagPass[]>`
		SELECT ge.tag, ge.timestamp
		FROM gate_events ge
		JOIN gate_event_events gee ON gee.gate_event_id = ge.id
		WHERE gee.event_id = ${eventId}
		  AND ge.tag = ANY(${tags})
		  AND ge.timestamp >= ${fromMs}
		  AND ge.timestamp <= ${untilMs ?? Number.MAX_SAFE_INTEGER}
		ORDER BY ge.timestamp
	`;
	return passes.map(({ tag, timestamp }) => ({ tag, timestamp: Number(timestamp) }));
}

/** The timestamps of those passes by transponder. */
export async function fetchPassesByTag(
	window: PassWindow,
	tx: Sql = sql
): Promise<Map<string, number[]>> {
	const byTag = Map.groupBy(await fetchPasses(window, tx), (pass) => pass.tag);
	return new Map([...byTag].map(([tag, own]) => [tag, own.map((pass) => pass.timestamp)]));
}
