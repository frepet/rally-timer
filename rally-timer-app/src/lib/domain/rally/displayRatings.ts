import { BASE_RATING } from '$lib/domain/ratings/elo';
import { computeRallyRatings } from '$lib/domain/ratings/rallyRatings';

import type { DisplayRallyRow, StageData } from './display';

export type RallyDisplay = { rows: DisplayRallyRow[]; stages: StageData[] };

/** Fills in rating changes: per stage, and over the whole rally. */
export function applyRallyRatings(
	{ rows, stages }: RallyDisplay,
	initialRatings: Map<string, number>
): RallyDisplay {
	const { finalRatings, stageDeltas } = computeRallyRatings(stages, initialRatings);
	return {
		rows: rows.map((row) => {
			const before = initialRatings.get(row.driver_uuid) ?? BASE_RATING;
			const rating = finalRatings.get(row.driver_uuid) ?? before;
			return { ...row, rating, rating_delta: rating - before };
		}),
		stages: stages.map((stage) => ({
			...stage,
			rows: stage.rows.map((row) => ({
				...row,
				rating_delta: stageDeltas.get(stage.name)?.get(row.driver_uuid)
			}))
		}))
	};
}
