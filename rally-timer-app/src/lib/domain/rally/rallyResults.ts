import { sum } from '$lib/domain/common/stats';

export type RallyStageRow = {
	rally_id: string;
	rally_name: string;
	driver_uuid: string;
	driver_name: string;
	class_id: number;
	class_name: string;
	elapsed_ms: number | null;
	dnf: boolean;
};

export type RallyDriverResult = {
	rally_id: string;
	rally_name: string;
	driver_uuid: string;
	driver_name: string;
	class_id: number;
	class_name: string;
	finished_stages: number;
	total_ms: number;
	is_dnf: boolean;
};

/** How far a driver has come in a rally. */
export type RallyProgress = Pick<RallyDriverResult, 'finished_stages' | 'total_ms'>;

type Rankable = RallyProgress & { driver_name: string; driver_uuid?: string };

/** Who leads: most finished stages, then the lowest time. */
export function compareRallyProgress(a: RallyProgress, b: RallyProgress): number {
	return b.finished_stages - a.finished_stages || a.total_ms - b.total_ms;
}

/**
 * Canonical ranking comparator for rally results.
 * DNF status is NOT a sort key: a DNF stage already carries a penalty time
 * (see `dnfPenalties.ts`) inside total_ms, so DNF drivers compete on time.
 * More finished stages rank higher (progress order for live rallies; once all
 * stages are closed everyone has a time in every stage, so this key ties out);
 * ties broken by total_ms asc, then name asc, then driver_uuid so equal names
 * still order deterministically.
 */
export function compareRallyDrivers(a: Rankable, b: Rankable): number {
	return (
		compareRallyProgress(a, b) ||
		a.driver_name.localeCompare(b.driver_name) ||
		(a.driver_uuid ?? '').localeCompare(b.driver_uuid ?? '')
	);
}

/**
 * Aggregate raw per-stage rows into one entry per (rally_id, class_id, driver_uuid).
 */
export function aggregateRallyResults(rows: RallyStageRow[]): RallyDriverResult[] {
	const byDriver = Map.groupBy(rows, (row) => `${row.rally_id}:${row.class_id}:${row.driver_uuid}`);
	return [...byDriver.values()].map((stageRows) => {
		const [first] = stageRows;
		const times = stageRows.flatMap((row) => (row.elapsed_ms === null ? [] : [row.elapsed_ms]));
		return {
			rally_id: first.rally_id,
			rally_name: first.rally_name,
			driver_uuid: first.driver_uuid,
			driver_name: first.driver_name,
			class_id: first.class_id,
			class_name: first.class_name,
			finished_stages: times.length,
			total_ms: sum(times),
			is_dnf: stageRows.some((row) => row.dnf)
		};
	});
}
