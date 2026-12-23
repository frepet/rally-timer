import type { HeatEntry, HeatResult } from '$lib/domain/rallycross/heat';
import { buildHeatLeaderboard } from '$lib/domain/rallycross/heatResults';
import { sql as db } from '$lib/server/db';

type HeatRow = {
	id: number;
	number: number;
	required_laps: number;
	started_at: number | null;
	closed_at: number | null;
};

type Cfg = { gate_id: string | null; cooldown_ms: number };

async function fetchEntriesForHeat(
	heat: HeatRow,
	cfg: Cfg,
	eventId: number,
	sql: typeof db = db
): Promise<Array<HeatEntry & { driver_uuid: string }>> {
	const isManual = heat.started_at === null;
	const upperTs = heat.closed_at ?? Number.MAX_SAFE_INTEGER;

	const rows = await sql<
		{
			driver_id: number;
			driver_name: string;
			class_id: number;
			class_name: string;
			driver_uuid: string;
			tag: string;
			ts_ms: number | null;
			dnf: boolean;
			dnf_time_ms: number | null;
			manual_position: number | null;
		}[]
	>`
		SELECT rhe.driver_id, d.name AS driver_name, d.class_id, c.name AS class_name,
		       d.uuid::text AS driver_uuid, d.tag, rhe.ts_ms, rhe.dnf, rhe.dnf_time_ms,
		       rhe.manual_position
		FROM rallycross_heat_entries rhe
		JOIN drivers d ON d.id  = rhe.driver_id
		JOIN classes c ON c.id  = d.class_id
		WHERE rhe.heat_id = ${heat.id}
	`;

	// One query for all entries' gate passes instead of one per entry.
	const timed = rows.filter((e) => !isManual && e.ts_ms !== null);
	const passesByTag = new Map<string, number[]>();
	if (timed.length > 0) {
		const minStart = Math.min(...timed.map((e) => Number(e.ts_ms)));
		const allPasses = await sql<{ tag: string; timestamp: number }[]>`
			SELECT tag, timestamp FROM gate_events
			WHERE id IN (SELECT gate_event_id FROM gate_event_events WHERE event_id = ${eventId})
			  AND tag = ANY(${timed.map((e) => e.tag)})
			  AND timestamp >= ${minStart}
			  AND timestamp <= ${upperTs}
			ORDER BY timestamp
		`;
		for (const p of allPasses) {
			const list = passesByTag.get(p.tag) ?? [];
			list.push(Number(p.timestamp));
			passesByTag.set(p.tag, list);
		}
	}

	return rows.map((e) => {
		const ts = Number(e.ts_ms ?? 0);
		const passes =
			!isManual && e.ts_ms !== null ? (passesByTag.get(e.tag) ?? []).filter((p) => p >= ts) : [];
		return {
			driver_id: e.driver_id,
			driver_name: e.driver_name,
			class_id: e.class_id,
			class_name: e.class_name,
			driver_uuid: e.driver_uuid,
			tag: e.tag,
			ts_ms: ts,
			dnf: e.dnf,
			dnf_time_ms: e.dnf_time_ms !== null ? Number(e.dnf_time_ms) : null,
			passes,
			manual_position: e.manual_position !== null ? Number(e.manual_position) : null
		};
	});
}

function toHeatResultsWithUuid(
	entries: Array<HeatEntry & { driver_uuid: string }>,
	heat: HeatRow,
	cooldownMs: number
): Array<HeatResult & { driver_uuid: string }> {
	const uuidMap = new Map(entries.map((e) => [e.driver_id, e.driver_uuid]));
	return buildHeatLeaderboard(entries, heat.number, heat.required_laps, cooldownMs).map((r) => ({
		...r,
		driver_uuid: uuidMap.get(r.driver_id) ?? ''
	}));
}

/** Fetches results for all closed heats (gate events bounded by closed_at). */
export async function fetchClosedHeatResults(
	cfg: Cfg,
	eventId: number,
	sql: typeof db = db
): Promise<Array<HeatResult & { driver_uuid: string }>> {
	const heats = await sql<HeatRow[]>`
		SELECT id, number, required_laps, started_at, closed_at
		FROM rallycross_heats WHERE event_id = ${eventId} AND closed_at IS NOT NULL ORDER BY number
	`;
	return (
		await Promise.all(
			heats.map(async (heat) => {
				const entries = await fetchEntriesForHeat(heat, cfg, eventId, sql);
				return toHeatResultsWithUuid(entries, heat, cfg.cooldown_ms);
			})
		)
	).flat();
}

/** Fetches results for all started heats (including live; gate events unbounded above). */
export async function fetchStartedHeatResults(
	cfg: Cfg,
	eventId: number,
	sql: typeof db = db
): Promise<Array<HeatResult & { driver_uuid: string }>> {
	const heats = await sql<HeatRow[]>`
		SELECT id, number, required_laps, started_at, closed_at
		FROM rallycross_heats WHERE event_id = ${eventId} AND started_at IS NOT NULL ORDER BY number
	`;
	return (
		await Promise.all(
			heats.map(async (heat) => {
				const entries = await fetchEntriesForHeat(heat, cfg, eventId, sql);
				return toHeatResultsWithUuid(entries, heat, cfg.cooldown_ms);
			})
		)
	).flat();
}

/** The heat currently in progress (started, not closed) with live results, or null. */
export async function fetchLiveHeat(
	cfg: Cfg,
	eventId: number,
	sql: typeof db = db
): Promise<{ heat: HeatRow; results: Array<HeatResult & { driver_uuid: string }> } | null> {
	const [heat] = await sql<HeatRow[]>`
		SELECT id, number, required_laps, started_at, closed_at
		FROM rallycross_heats
		WHERE event_id = ${eventId} AND started_at IS NOT NULL AND closed_at IS NULL
		ORDER BY number DESC LIMIT 1
	`;
	if (!heat) return null;
	const entries = await fetchEntriesForHeat(heat, cfg, eventId, sql);
	return { heat, results: toHeatResultsWithUuid(entries, heat, cfg.cooldown_ms) };
}
