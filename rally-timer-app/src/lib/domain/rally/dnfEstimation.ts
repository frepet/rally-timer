import { median } from '$lib/domain/common/stats';

export type StageResult = {
	driver_tag: string;
	stage_id: number;
	elapsed_ms: number;
};

/**
 * Estimates the time a driver would have set on a stage they did not finish:
 * their median pace relative to the field on their other stages, applied to the
 * field's median on this one. Null when there is nothing to compare with.
 */
export function estimateDnfTime(
	driverTag: string,
	targetStageId: number,
	allResults: StageResult[]
): number | null {
	const fieldMedian = (stageId: number): number | null =>
		median(
			allResults
				.filter((r) => r.stage_id === stageId && r.driver_tag !== driverTag)
				.map((r) => r.elapsed_ms)
		);

	const targetMedian = fieldMedian(targetStageId);
	const paceRatios = allResults
		.filter((r) => r.driver_tag === driverTag && r.stage_id !== targetStageId)
		.flatMap((r) => {
			const stageMedian = fieldMedian(r.stage_id);
			return stageMedian === null ? [] : [r.elapsed_ms / stageMedian];
		});
	const typicalRatio = median(paceRatios);
	if (targetMedian === null || typicalRatio === null) return null;
	return Math.round(typicalRatio * targetMedian);
}
