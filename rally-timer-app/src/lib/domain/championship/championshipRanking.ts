import type { SubmittableEventType } from '$lib/domain/events/events';
import {
	aggregateRallyResults,
	compareRallyDrivers,
	type RallyDriverResult,
	type RallyStageRow
} from '$lib/domain/rally/rallyResults';
import { buildRxDisplayFromSubmission } from '$lib/domain/rallycross/submittedDisplay';

export type RankedRallyDriverResult = RallyDriverResult & { position: number };

export type ChampionshipResultRow = RallyStageRow & {
	event_type: SubmittableEventType;
	stage_name: string;
	best_lap_ms: number | null;
	heat_position: number | null;
};

type Comparator = (a: RallyDriverResult, b: RallyDriverResult) => number;

/** Assigns 1-based positions within each (rally_id, class_id), in `compare` order. */
function rankWithinClass(
	results: RallyDriverResult[],
	compare: Comparator
): RankedRallyDriverResult[] {
	const groups = Map.groupBy(results, (row) => `${row.rally_id}:${row.class_id}`);
	return [...groups.values()].flatMap((group) =>
		group.sort(compare).map((row, i) => ({ ...row, position: i + 1 }))
	);
}

/**
 * Within each (rally_id, class_id), assigns positions using the canonical rally ranking order.
 * Input must already be aggregated per driver (one entry per driver per rally per class).
 */
export function rankRallyResultsByClass(rows: RallyDriverResult[]): RankedRallyDriverResult[] {
	return rankWithinClass(rows, compareRallyDrivers);
}

/** Orders drivers as in the rallycross event's own standings. */
function rallycrossComparator(rows: ChampionshipResultRow[]): Comparator {
	const order = buildRxDisplayFromSubmission(rows).standings.map(
		(standing) => standing.driver_uuid ?? standing.driver_name
	);
	const rank = (result: RallyDriverResult): number => {
		const byUuid = order.indexOf(result.driver_uuid);
		return byUuid === -1 ? order.indexOf(result.driver_name) : byUuid;
	};
	return (a, b) => rank(a) - rank(b);
}

/**
 * Championship positions per (rally, class). Rally events rank by total time; a
 * rallycross event ranks by its own event standings (heat points from the heat
 * placings, as shown on the event page), since lapped finishers and DNFs make
 * time meaningless for comparing drivers.
 */
export function rankChampionshipResults(rows: ChampionshipResultRow[]): RankedRallyDriverResult[] {
	return [...Map.groupBy(rows, (row) => row.rally_id).values()].flatMap((eventRows) =>
		rankWithinClass(
			aggregateRallyResults(eventRows),
			eventRows[0].event_type === 'rallycross'
				? rallycrossComparator(eventRows)
				: compareRallyDrivers
		)
	);
}
