import { assignPositionsAndDeltas } from '$lib/domain/common/ranking';
import { sum } from '$lib/domain/common/stats';

import type { DisplayRallyRow, StageData } from './display';
import { compareRallyDrivers } from './rallyResults';

/** Overall rally leaderboard, from the stage leaderboards. */
export function buildRallyRows(stages: StageData[]): DisplayRallyRow[] {
	const stageRowsByDriver = Map.groupBy(
		stages.flatMap((stage) => stage.rows),
		(row) => row.driver_uuid
	);
	const rows = [...stageRowsByDriver].map(([driver_uuid, stageRows]): DisplayRallyRow => {
		const dnfCount = stageRows.filter((row) => row.dnf).length;
		return {
			driver_uuid,
			driver_name: stageRows[0].driver_name,
			class_name: stageRows[0].class_name,
			total_ms: sum(stageRows.map((row) => row.stage_ms)),
			penalty_ms: sum(stageRows.map((row) => row.penalty_ms)),
			// A DNF row still has a penalty time, so it counts as a completed stage.
			finished_stages: stageRows.length,
			delta_p1: null,
			delta_prev: null,
			position: 0,
			dnf: dnfCount > 0,
			dnf_count: dnfCount,
			group_leader: false
		};
	});
	rows.sort(compareRallyDrivers);
	rankWithinStageGroups(rows);
	return rows;
}

/**
 * While a stage is live, drivers who have finished it have one stage more than
 * those still out on it. Totals across different stage counts are not
 * comparable, so gaps are measured within each finished-stages group, and each
 * group's first driver is treated like a leader. Positions stay continuous
 * across groups.
 */
function rankWithinStageGroups(sortedRows: DisplayRallyRow[]): void {
	let ranked = 0;
	for (const group of Map.groupBy(sortedRows, (row) => row.finished_stages).values()) {
		assignPositionsAndDeltas(group, (row) => row.total_ms);
		group[0].group_leader = true;
		for (const row of group) row.position += ranked;
		ranked += group.length;
	}
}
