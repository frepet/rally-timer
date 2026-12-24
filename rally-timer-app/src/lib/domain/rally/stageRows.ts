import { assignPositionsAndDeltas } from '$lib/domain/common/ranking';

import type { DisplayStageRow } from './display';

type StageRowResult = Omit<DisplayStageRow, 'position' | 'delta_p1' | 'delta_prev'>;

/** The leaderboard of one stage: fastest first, with positions and gaps. */
export function rankStageRows(results: StageRowResult[]): DisplayStageRow[] {
	const rows = results
		.toSorted((a, b) => a.stage_ms - b.stage_ms)
		.map((result) => ({ ...result, position: 0, delta_p1: null, delta_prev: null }));
	assignPositionsAndDeltas(rows, (row) => row.stage_ms);
	return rows;
}
