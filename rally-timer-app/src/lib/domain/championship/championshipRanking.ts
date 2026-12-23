import { buildRxDisplayFromSubmission } from '$lib/domain/rallycross/rallycrossDisplay';
import {
	aggregateRallyResults,
	compareRallyDrivers,
	type RallyDriverResult,
	type RallyStageRow
} from '$lib/domain/rally/rallyResults';

export type { RallyDriverResult };

export type RankedRallyDriverResult = RallyDriverResult & { position: number };

/**
 * Within each (rally_id, class_id), assigns positions using the canonical rally ranking order.
 * Input must already be aggregated per driver (one entry per driver per rally per class).
 */
export function rankRallyResultsByClass(rows: RallyDriverResult[]): RankedRallyDriverResult[] {
	const groups = new Map<string, RallyDriverResult[]>();
	for (const row of rows) {
		const key = `${row.rally_id}:${row.class_id}`;
		const bucket = groups.get(key) ?? [];
		bucket.push(row);
		groups.set(key, bucket);
	}

	const ranked: RankedRallyDriverResult[] = [];
	for (const bucket of groups.values()) {
		const sorted = [...bucket].sort(compareRallyDrivers);
		sorted.forEach((row, i) => ranked.push({ ...row, position: i + 1 }));
	}
	return ranked;
}

export type ChampionshipResultRow = RallyStageRow & {
	event_type: 'rally' | 'rallycross' | 'training';
	stage_name: string;
	best_lap_ms: number | null;
	heat_position: number | null;
};

/**
 * Championship positions per (rally, class). Rally events rank by total time; a
 * rallycross event ranks by its own event standings (heat points from the heat
 * placings, as shown on the event page), since lapped finishers and DNFs make
 * time meaningless for comparing drivers.
 */
export function rankChampionshipResults(rows: ChampionshipResultRow[]): RankedRallyDriverResult[] {
	const byRally = new Map<string, ChampionshipResultRow[]>();
	for (const row of rows) {
		const bucket = byRally.get(row.rally_id) ?? [];
		bucket.push(row);
		byRally.set(row.rally_id, bucket);
	}

	const ranked: RankedRallyDriverResult[] = [];
	for (const rallyRows of byRally.values()) {
		const aggregated = aggregateRallyResults(rallyRows);
		if (rallyRows[0].event_type !== 'rallycross') {
			ranked.push(...rankRallyResultsByClass(aggregated));
			continue;
		}
		const order = buildRxDisplayFromSubmission(rallyRows).standings.map(
			(s) => s.driver_uuid ?? s.driver_name
		);
		const rank = (r: RallyDriverResult): number => {
			const i = order.indexOf(r.driver_uuid);
			return i === -1 ? order.indexOf(r.driver_name) : i;
		};
		const byClass = new Map<number, RallyDriverResult[]>();
		for (const r of aggregated) {
			const bucket = byClass.get(r.class_id) ?? [];
			bucket.push(r);
			byClass.set(r.class_id, bucket);
		}
		for (const bucket of byClass.values()) {
			[...bucket]
				.sort((a, b) => rank(a) - rank(b))
				.forEach((r, i) => ranked.push({ ...r, position: i + 1 }));
		}
	}
	return ranked;
}
