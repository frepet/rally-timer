import type { Heat } from '$lib/contracts/rallycross';
import type { HeatEntry, HeatResult } from '$lib/domain/rallycross/heat';
import { buildHeatLeaderboard } from '$lib/domain/rallycross/heatResults';
import { heatStatus } from '$lib/domain/rallycross/heatStatus';
import { sql, type Sql } from '$lib/server/db';
import { fetchPassesByTag } from '$lib/server/gates/passQueries';

import { fetchActiveHeat, fetchHeatEntries, fetchHeats } from './heatQueries';

export type HeatResultWithUuid = HeatResult & { driver_uuid: string };

/** The heat's entries with each driver's passes from their start until the heat closed. */
export async function fetchTimedEntries(
	heat: Heat,
	eventId: number,
	tx: Sql = sql
): Promise<(HeatEntry & { driver_uuid: string })[]> {
	const entries = await fetchHeatEntries(heat.id, tx);
	const starts = entries.flatMap((entry) => entry.ts_ms ?? []);
	// A heat that was never started has its result entered by hand.
	const passes =
		heat.started_at === null || starts.length === 0
			? new Map<string, number[]>()
			: await fetchPassesByTag(
					{
						eventId,
						tags: entries.map((entry) => entry.tag),
						fromMs: Math.min(...starts),
						untilMs: heat.closed_at
					},
					tx
				);
	return entries.map((entry) => {
		const { ts_ms } = entry;
		const own = ts_ms === null ? [] : (passes.get(entry.tag) ?? []);
		return { ...entry, ts_ms: ts_ms ?? 0, passes: own.filter((pass) => pass >= (ts_ms ?? 0)) };
	});
}

/** One heat's results, best first. */
async function fetchHeatResults(
	heat: Heat,
	eventId: number,
	cooldownMs: number,
	tx: Sql
): Promise<HeatResultWithUuid[]> {
	const entries = await fetchTimedEntries(heat, eventId, tx);
	const uuids = new Map(entries.map((entry) => [entry.driver_id, entry.driver_uuid]));
	return buildHeatLeaderboard(entries, heat.number, heat.required_laps, cooldownMs).map(
		(result) => ({ ...result, driver_uuid: uuids.get(result.driver_id) ?? '' })
	);
}

async function fetchResultsOf(
	heats: Heat[],
	eventId: number,
	cooldownMs: number,
	tx: Sql
): Promise<HeatResultWithUuid[]> {
	const results = await Promise.all(
		heats.map((heat) => fetchHeatResults(heat, eventId, cooldownMs, tx))
	);
	return results.flat();
}

/** Results of every closed heat, heat by heat, best first within each. */
export async function fetchClosedHeatResults(
	eventId: number,
	cooldownMs: number,
	tx: Sql = sql
): Promise<HeatResultWithUuid[]> {
	const closed = (await fetchHeats(eventId, tx)).filter((heat) => heat.closed_at !== null);
	return fetchResultsOf(closed, eventId, cooldownMs, tx);
}

/** Results of every closed heat and of the one still running. */
export async function fetchBegunHeatResults(
	eventId: number,
	cooldownMs: number
): Promise<HeatResultWithUuid[]> {
	const begun = (await fetchHeats(eventId)).filter((heat) => heatStatus(heat) !== 'pending');
	return fetchResultsOf(begun, eventId, cooldownMs, sql);
}

/** The running heat with its results so far; null when no heat is running. */
export async function fetchLiveHeat(
	eventId: number,
	cooldownMs: number
): Promise<{ heat: Heat; results: HeatResultWithUuid[] } | null> {
	const heat = await fetchActiveHeat(eventId);
	if (!heat) return null;
	return { heat, results: await fetchHeatResults(heat, eventId, cooldownMs, sql) };
}
