import { resolveStageOutcome } from './stageOutcome';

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

export type FinishRow = {
	stage_id: number;
	tag: string;
	timestamp: number;
	penalty_ms: number;
	dnf: boolean;
	synthetic: boolean;
};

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

/** One result per driver and started stage; `elapsed_ms` is null without a valid finish. */
export function buildStageTimes(startRows: StartRow[], finishRows: FinishRow[]): StageTimeResult[] {
	const finishesByStageTag = Map.groupBy(finishRows, (row) => `${row.stage_id}:${row.tag}`);
	const startsByDriverStage = Map.groupBy(startRows, (row) => `${row.driver_id}:${row.stage_id}`);
	const stageOrder = chronologicalStageOrder(startRows);

	return [...startsByDriverStage.values()].map((starts) => {
		const [first] = starts;
		const outcome = resolveStageOutcome(
			starts.map((start) => start.ts_ms),
			finishesByStageTag.get(`${first.stage_id}:${first.driver_tag}`) ?? []
		);
		return {
			driver_id: first.driver_id,
			driver_uuid: first.driver_uuid,
			driver_name: first.driver_name,
			class_id: first.class_id,
			class_name: first.class_name,
			stage_name: first.stage_name,
			stage_order: stageOrder.get(first.stage_id) ?? 0,
			elapsed_ms: outcome?.elapsed_ms ?? null,
			dnf: outcome?.dnf ?? false,
			synthetic: outcome?.synthetic ?? false
		};
	});
}
