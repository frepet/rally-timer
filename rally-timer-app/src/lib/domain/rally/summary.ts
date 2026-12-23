import {
	assignPositionsAndDeltas,
	type DisplayRallyRow,
	type DisplayStageRow,
	type StageData,
	type StageStatus
} from '$lib/domain/common/results';

import { compareRallyDrivers } from './rallyResults';
import { calculateStageTime } from './timing';

export type SummaryDriver = {
	id: number;
	uuid: string;
	name: string;
	class_name: string;
	rfid_tag: string | number | null;
};

export type SummaryStage = {
	id: number;
	name: string;
	is_closed: boolean;
};

export type SummaryStartEvent = {
	driver_id: number;
	stage_id: number;
	ts: number | string;
};

export type SummaryFinishEvent = {
	stage_id: number;
	tag: string | number;
	ts: number | string;
	dnf?: boolean;
	penalty_ms?: number;
	synthetic?: boolean;
};

export function buildStageData(
	drivers: SummaryDriver[],
	stages: SummaryStage[],
	starts: SummaryStartEvent[],
	finishes: SummaryFinishEvent[]
): StageData[] {
	return stages.map((stage) => {
		const rows: DisplayStageRow[] = drivers.flatMap((driver) => {
			if (driver.rfid_tag == null) return [];

			const driverStarts = starts
				.filter((se) => se.stage_id === stage.id && se.driver_id === driver.id)
				.map((se) => Number(se.ts));

			const driverFinishes = finishes.filter(
				(fe) => fe.stage_id === stage.id && String(fe.tag) === String(driver.rfid_tag)
			);

			const penalty_ms = driverFinishes.reduce((sum, fe) => sum + Number(fe.penalty_ms ?? 0), 0);
			const effectiveTs = (fe: SummaryFinishEvent) => Number(fe.ts) + Number(fe.penalty_ms ?? 0);

			const elapsed = calculateStageTime(driverStarts, driverFinishes.map(effectiveTs));
			if (elapsed === null) return [];

			// DNF: all valid finishes (after latest start) are synthetic DNF placeholders
			const latestStart =
				driverStarts.length > 0 ? driverStarts.reduce((max, s) => (s > max ? s : max)) : 0;
			const validFinishes = driverFinishes.filter((fe) => effectiveTs(fe) >= latestStart);
			const dnf = !validFinishes.some((fe) => !fe.dnf);
			const winningFinish = validFinishes.reduce<SummaryFinishEvent | null>(
				(min, fe) => (min === null || effectiveTs(fe) < effectiveTs(min) ? fe : min),
				null
			);
			const synthetic = !dnf && (winningFinish?.synthetic ?? false);

			return [
				{
					driver_uuid: driver.uuid,
					driver_name: driver.name,
					class_name: driver.class_name,
					stage_ms: elapsed,
					penalty_ms,
					delta_p1: null,
					delta_prev: null,
					position: 0,
					dnf,
					synthetic
				}
			];
		});

		rows.sort((a, b) => a.stage_ms - b.stage_ms);
		assignPositionsAndDeltas(rows, (r) => r.stage_ms);

		const hasStarts = starts.some((se) => se.stage_id === stage.id);
		const status: StageStatus = stage.is_closed ? 'closed' : hasStarts ? 'live' : 'upcoming';

		return { id: stage.id, name: stage.name, status, rows };
	});
}

export function buildRallyRows(stageData: StageData[]): DisplayRallyRow[] {
	const totals = new Map<
		string,
		{
			driver_name: string;
			class_name: string;
			total: number;
			penalty: number;
			finished: number;
			dnfCount: number;
		}
	>();

	for (const stage of stageData) {
		for (const row of stage.rows) {
			const existing = totals.get(row.driver_uuid) ?? {
				driver_name: row.driver_name,
				class_name: row.class_name,
				total: 0,
				penalty: 0,
				finished: 0,
				dnfCount: 0
			};
			existing.total += row.stage_ms;
			existing.penalty += row.penalty_ms;
			// A DNF row still has a penalty time, so it counts as a completed stage.
			existing.finished++;
			if (row.dnf) existing.dnfCount++;
			totals.set(row.driver_uuid, existing);
		}
	}

	const rows: DisplayRallyRow[] = [...totals.entries()].map(([uuid, v]) => ({
		driver_uuid: uuid,
		driver_name: v.driver_name,
		class_name: v.class_name,
		total_ms: v.total,
		penalty_ms: v.penalty,
		finished_stages: v.finished,
		delta_p1: null,
		delta_prev: null,
		position: 0,
		dnf: v.dnfCount > 0,
		dnf_count: v.dnfCount,
		group_leader: false
	}));

	rows.sort(compareRallyDrivers);
	// While a stage is live, drivers who have finished it have one stage more
	// than those still out on it. Totals across different stage counts are not
	// comparable, so gaps are measured within each finished-stages group, and
	// each group's first driver is treated like a leader. Positions stay
	// continuous across groups.
	let start = 0;
	while (start < rows.length) {
		let end = start;
		while (end < rows.length && rows[end].finished_stages === rows[start].finished_stages) end++;
		const group = rows.slice(start, end);
		assignPositionsAndDeltas(group, (r) => r.total_ms);
		group.forEach((r, i) => {
			r.position = start + i + 1;
			r.group_leader = i === 0;
		});
		start = end;
	}
	return rows;
}
