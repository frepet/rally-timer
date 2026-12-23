/** A driver who did not finish a stage. */
export type DnfEntry = {
	driver_name: string;
	driver_tag: string;
	stage_id: number;
	stage_name: string;
};

type RallyRecords = {
	drivers: { name: string; rfid_tag: string }[];
	stages: { id: number; name: string }[];
	finish_events: { stage_id: number; tag: string; dnf: boolean }[];
};

/** Every DNF by a known driver. */
export function listDnfs({ drivers, stages, finish_events }: RallyRecords): DnfEntry[] {
	const driverNames = new Map(drivers.map((driver) => [driver.rfid_tag, driver.name]));
	const stageNames = new Map(stages.map((stage) => [stage.id, stage.name]));
	return finish_events
		.filter((finish) => finish.dnf)
		.flatMap(({ tag, stage_id }) => {
			const driver_name = driverNames.get(tag);
			const stage_name = stageNames.get(stage_id);
			if (driver_name === undefined || stage_name === undefined) return [];
			return [{ driver_name, driver_tag: tag, stage_id, stage_name }];
		});
}
