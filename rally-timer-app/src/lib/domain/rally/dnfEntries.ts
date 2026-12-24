import { liveOutcomes, type LiveFinishEvent, type LiveStartEvent } from './liveStages';

/** A driver who did not finish a stage. */
export type DnfEntry = {
	driver_name: string;
	driver_tag: string;
	stage_id: number;
	stage_name: string;
};

type RallyRecords = {
	drivers: { id: number; name: string; rfid_tag: string }[];
	stages: { id: number; name: string }[];
	start_events: LiveStartEvent[];
	finish_events: LiveFinishEvent[];
};

/** Every stage whose result is a DNF. A finish that was uploaded late has replaced its DNF. */
export function listDnfs(records: RallyRecords): DnfEntry[] {
	const { drivers, stages, start_events, finish_events } = records;
	return stages.flatMap((stage) =>
		liveOutcomes(stage.id, drivers, start_events, finish_events)
			.filter(({ outcome }) => outcome.dnf)
			.map(({ driver }) => ({
				driver_name: driver.name,
				driver_tag: driver.rfid_tag,
				stage_id: stage.id,
				stage_name: stage.name
			}))
	);
}
