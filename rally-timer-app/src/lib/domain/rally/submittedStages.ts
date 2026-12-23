import { assignPositionsAndDeltas } from '$lib/domain/common/ranking';

import type { DisplayStageRow, StageData } from './display';

export type SubmittedStageResult = {
	driver_uuid: string;
	driver_name: string;
	class_name: string;
	stage_name: string;
	/** Missing on results submitted before the order was stored. */
	stage_order?: number;
	elapsed_ms: number | null;
	dnf: boolean;
	synthetic?: boolean;
};

/** Stage names in driving order; alphabetical for results stored without an order. */
function orderedStageNames(results: SubmittedStageResult[]): string[] {
	const orderByName = new Map(results.map((r) => [r.stage_name, r.stage_order ?? 0]));
	const names = [...orderByName.keys()];
	if (!results.some((r) => r.stage_order != null)) return names.sort();
	return names.sort((a, b) => orderByName.get(a)! - orderByName.get(b)!);
}

/** Leaderboard of every stage of a submitted rally. */
export function buildSubmittedStages(results: SubmittedStageResult[]): StageData[] {
	return orderedStageNames(results).map((name) => {
		const rows = results.flatMap((r): DisplayStageRow[] =>
			r.stage_name !== name || r.elapsed_ms === null
				? []
				: [
						{
							driver_uuid: r.driver_uuid,
							driver_name: r.driver_name,
							class_name: r.class_name,
							stage_ms: r.elapsed_ms,
							penalty_ms: 0,
							delta_p1: null,
							delta_prev: null,
							position: 0,
							dnf: r.dnf,
							synthetic: r.synthetic ?? false
						}
					]
		);
		rows.sort((a, b) => a.stage_ms - b.stage_ms);
		assignPositionsAndDeltas(rows, (row) => row.stage_ms);
		return { name, status: 'closed', rows };
	});
}
