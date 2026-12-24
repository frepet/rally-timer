import { resolveStageOutcome, type StageFinish, type StageOutcome } from './stageOutcome';

export type StartRow = {
	driver_id: number;
	stage_id: number;
	ts_ms: number;
	driver_uuid: string;
	driver_name: string;
	driver_tag: string;
	class_id: number;
	class_name: string;
	stage_name: string;
};

export type FinishRow = StageFinish & { stage_id: number; tag: string };

export type StageTimeResult = {
	driver_id: number;
	driver_uuid: string;
	driver_name: string;
	class_id: number;
	class_name: string;
	stage_name: string;
	stage_order: number;
	elapsed_ms: number | null;
	dnf: boolean;
	synthetic: boolean;
};

/** 0-based position of each stage, ordered by its first start. */
function chronologicalStageOrder(starts: StartRow[]): Map<number, number> {
	const firstStarts = [...Map.groupBy(starts, (start) => start.stage_id)].map(
		([stageId, rows]) => ({ stageId, firstMs: Math.min(...rows.map((row) => row.ts_ms)) })
	);
	firstStarts.sort((a, b) => a.firstMs - b.firstMs);
	return new Map(firstStarts.map(({ stageId }, index) => [stageId, index]));
}

/** How each driver did on each stage they started; `outcome` is null without a valid finish. */
export function resolveOutcomes<Finish extends FinishRow>(
	startRows: StartRow[],
	finishRows: Finish[]
): { start: StartRow; outcome: StageOutcome<Finish> | null }[] {
	const finishesByStageTag = Map.groupBy(finishRows, (row) => `${row.stage_id}:${row.tag}`);
	const startsByDriverStage = Map.groupBy(startRows, (row) => `${row.driver_id}:${row.stage_id}`);
	return [...startsByDriverStage.values()].map((starts) => {
		const [start] = starts;
		return {
			start,
			outcome: resolveStageOutcome(
				starts.map(({ ts_ms }) => ts_ms),
				finishesByStageTag.get(`${start.stage_id}:${start.driver_tag}`) ?? []
			)
		};
	});
}

/** One result per driver and started stage; `elapsed_ms` is null without a valid finish. */
export function buildStageTimes(startRows: StartRow[], finishRows: FinishRow[]): StageTimeResult[] {
	const stageOrder = chronologicalStageOrder(startRows);
	return resolveOutcomes(startRows, finishRows).map(({ start, outcome }) => ({
		driver_id: start.driver_id,
		driver_uuid: start.driver_uuid,
		driver_name: start.driver_name,
		class_id: start.class_id,
		class_name: start.class_name,
		stage_name: start.stage_name,
		stage_order: stageOrder.get(start.stage_id) ?? 0,
		elapsed_ms: outcome?.elapsed_ms ?? null,
		dnf: outcome?.dnf ?? false,
		synthetic: outcome?.synthetic ?? false
	}));
}

/** Each driver's time so far, over the stages they have completed. */
export function rallyTotals(
	stageTimes: Pick<StageTimeResult, 'driver_id' | 'elapsed_ms'>[]
): Map<number, number> {
	const totals = new Map<number, number>();
	for (const { driver_id, elapsed_ms } of stageTimes) {
		if (elapsed_ms !== null) totals.set(driver_id, (totals.get(driver_id) ?? 0) + elapsed_ms);
	}
	return totals;
}
