import { estimateDnfTime, type StageResult } from './dnfEstimation';
import { resolveOutcomes, type FinishRow, type StartRow } from './stageTimes';

export type RecordedFinish = FinishRow & { id: number };

type CountedFinish = { start: StartRow; finish: RecordedFinish; elapsed_ms: number };

/** The finish that decided each driver's time, for every stage they completed. */
function countedFinishes(starts: StartRow[], finishes: RecordedFinish[]): CountedFinish[] {
	return resolveOutcomes(starts, finishes).flatMap(({ start, outcome }) =>
		outcome === null || outcome.dnf
			? []
			: [{ start, finish: outcome.finish, elapsed_ms: outcome.elapsed_ms }]
	);
}

export type StageFinisher = {
	finish_event_id: number;
	timestamp: number;
	penalty_ms: number;
	driver_id: number;
	driver_name: string;
};

/** Who completed the stage, with the finish a penalty has to be put on. */
export function stageFinishers(
	stageId: number,
	starts: StartRow[],
	finishes: RecordedFinish[]
): StageFinisher[] {
	return countedFinishes(starts, finishes)
		.filter(({ start }) => start.stage_id === stageId)
		.map(({ start, finish }) => ({
			finish_event_id: finish.id,
			timestamp: finish.timestamp,
			penalty_ms: finish.penalty_ms,
			driver_id: start.driver_id,
			driver_name: start.driver_name
		}))
		.sort((a, b) => a.driver_id - b.driver_id);
}

/** Every completed stage without penalties, which say nothing about a driver's pace. */
export function drivingTimes(starts: StartRow[], finishes: RecordedFinish[]): StageResult[] {
	return countedFinishes(starts, finishes).map(({ start, finish, elapsed_ms }) => ({
		driver_tag: start.driver_tag,
		stage_id: start.stage_id,
		elapsed_ms: elapsed_ms - finish.penalty_ms
	}));
}

export type FixableDnf = {
	/** The placeholder. */
	finish_event_id: number;
	start_ms: number;
	/** The time the driver would likely have set; null without enough results. */
	estimated_ms: number | null;
};

/** The driver's DNF on the stage; null when a real finish counts, or none at all. */
export function fixableDnf(
	driverTag: string,
	stageId: number,
	starts: StartRow[],
	finishes: RecordedFinish[]
): FixableDnf | null {
	const outcome = resolveOutcomes(starts, finishes).find(
		({ start }) => start.driver_tag === driverTag && start.stage_id === stageId
	)?.outcome;
	if (!outcome?.dnf) return null;
	return {
		finish_event_id: outcome.finish.id,
		start_ms: outcome.start_ms,
		estimated_ms: estimateDnfTime(driverTag, stageId, drivingTimes(starts, finishes))
	};
}
