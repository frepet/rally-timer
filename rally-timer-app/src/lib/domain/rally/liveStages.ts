import { assignPositionsAndDeltas } from '$lib/domain/common/ranking';

import type { DisplayStageRow, StageData, StageStatus } from './display';
import { resolveStageOutcome, type StageFinish, type StageOutcome } from './stageOutcome';

export type LiveDriver = {
	id: number;
	uuid: string;
	name: string;
	class_name: string;
	rfid_tag: string | number | null;
};

export type LiveStage = {
	id: number;
	name: string;
	is_closed: boolean;
};

export type LiveStartEvent = {
	driver_id: number;
	stage_id: number;
	ts: number | string;
};

export type LiveFinishEvent = {
	stage_id: number;
	tag: string | number;
	ts: number | string;
	dnf?: boolean;
	penalty_ms?: number;
	synthetic?: boolean;
};

function toStageFinish(event: LiveFinishEvent): StageFinish {
	return {
		timestamp: Number(event.ts),
		penalty_ms: Number(event.penalty_ms ?? 0),
		dnf: event.dnf ?? false,
		synthetic: event.synthetic ?? false
	};
}

function stageStatus(stage: LiveStage, hasStarts: boolean): StageStatus {
	if (stage.is_closed) return 'closed';
	return hasStarts ? 'live' : 'upcoming';
}

/** How every driver with a valid finish did on one stage. */
export function liveOutcomes<Driver extends Pick<LiveDriver, 'id' | 'rfid_tag'>>(
	stageId: number,
	drivers: Driver[],
	starts: LiveStartEvent[],
	finishes: LiveFinishEvent[]
): { driver: Driver; outcome: StageOutcome }[] {
	const stageStarts = starts.filter((start) => start.stage_id === stageId);
	const stageFinishes = finishes.filter((finish) => finish.stage_id === stageId);
	return drivers.flatMap((driver) => {
		if (driver.rfid_tag == null) return [];
		const outcome = resolveStageOutcome(
			stageStarts.filter((start) => start.driver_id === driver.id).map((s) => Number(s.ts)),
			stageFinishes
				.filter((finish) => String(finish.tag) === String(driver.rfid_tag))
				.map(toStageFinish)
		);
		return outcome === null ? [] : [{ driver, outcome }];
	});
}

/** Leaderboard of every stage of a rally that is still being driven, from its raw events. */
export function buildLiveStages(
	drivers: LiveDriver[],
	stages: LiveStage[],
	starts: LiveStartEvent[],
	finishes: LiveFinishEvent[]
): StageData[] {
	return stages.map((stage) => {
		const rows = liveOutcomes(stage.id, drivers, starts, finishes).map(
			({ driver, outcome }): DisplayStageRow => ({
				driver_uuid: driver.uuid,
				driver_name: driver.name,
				class_name: driver.class_name,
				stage_ms: outcome.elapsed_ms,
				penalty_ms: outcome.finish.penalty_ms,
				delta_p1: null,
				delta_prev: null,
				position: 0,
				dnf: outcome.dnf,
				synthetic: outcome.synthetic
			})
		);
		rows.sort((a, b) => a.stage_ms - b.stage_ms);
		assignPositionsAndDeltas(rows, (row) => row.stage_ms);
		return {
			id: stage.id,
			name: stage.name,
			status: stageStatus(
				stage,
				starts.some((start) => start.stage_id === stage.id)
			),
			rows
		};
	});
}
