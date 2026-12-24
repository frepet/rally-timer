import { minOrNull, roundedMedian, sum } from '$lib/domain/common/stats';

import type { RxDisplay, RxHeatEntryDisplay } from './display';
import { addBestTotalGaps, gapsToDriverAhead } from './gaps';
import { heatElapsedMs } from './heatResults';
import { timedLaps } from './laps';
import { compareBestTotals, compareStandings, heatPoints } from './standingsRules';
import { parseHeatStageName } from './submission';

/** A stored heat result. Rows from older submissions lack the optional fields. */
export type SubmittedHeatRow = {
	stage_name: string;
	driver_uuid?: string;
	heat_position?: number | null;
	driver_name: string;
	class_name: string;
	elapsed_ms: number | null;
	best_lap_ms: number | null;
	dnf: boolean;
	lap_times_ms?: number[] | null;
};

/** Heat order: the stored position, or for older rows finishers by time and then DNFs. */
function compareSubmittedRows(a: SubmittedHeatRow, b: SubmittedHeatRow): number {
	if (a.heat_position != null && b.heat_position != null) return a.heat_position - b.heat_position;
	if (a.dnf !== b.dnf) return a.dnf ? 1 : -1;
	const byTime = a.dnf ? 0 : (a.elapsed_ms ?? 0) - (b.elapsed_ms ?? 0);
	return byTime || a.driver_name.localeCompare(b.driver_name);
}

type RankedEntry = {
	row: SubmittedHeatRow;
	points: number;
	finished: boolean;
	display: RxHeatEntryDisplay;
};

/** A finisher without a time or laps was placed by a judge. */
const isFinished = (row: SubmittedHeatRow): boolean =>
	!row.dnf && (row.elapsed_ms !== null || !row.lap_times_ms?.length);

function rankSubmittedHeat(rows: SubmittedHeatRow[]): RankedEntry[] {
	const sorted = [...rows].sort(compareSubmittedRows);
	const winnerLaps = Math.max(0, ...sorted.map((row) => row.lap_times_ms?.length ?? 0));
	// Only the time of a finisher is stored; the others show how far they came.
	const times = sorted.map((row) =>
		isFinished(row) ? row.elapsed_ms : heatElapsedMs({ laps: row.lap_times_ms ?? [] })
	);
	const gaps = gapsToDriverAhead(
		sorted.map((row, i) =>
			row.lap_times_ms == null
				? null
				: { finished: isFinished(row), lap_count: row.lap_times_ms.length, ms: times[i] }
		)
	);
	const points = heatPoints(sorted);
	return sorted.map((row, i) => {
		const finished = isFinished(row);
		const lapCount = row.lap_times_ms?.length ?? null;
		return {
			row,
			finished,
			points: points[i],
			display: {
				driver_uuid: row.driver_uuid ?? null,
				driver_name: row.driver_name,
				class_name: row.class_name,
				position: i + 1,
				dnf: row.dnf,
				total_ms: times[i],
				best_lap_ms: row.best_lap_ms,
				lap_count: lapCount,
				laps_down:
					finished && row.elapsed_ms !== null && lapCount !== null ? winnerLaps - lapCount : null,
				median_lap_ms: roundedMedian(timedLaps(row.lap_times_ms ?? [])),
				delta_ms: gaps[i],
				rating_delta: null
			}
		};
	});
}

/** One driver's standing over all their heats, given in display order. */
function submittedStanding(entries: RankedEntry[]) {
	const latest = entries[entries.length - 1];
	const [best] = entries
		.map(({ row, display }) => ({
			best_total_ms: row.dnf ? null : row.elapsed_ms,
			best_total_laps: display.lap_count,
			best_total_full_distance: !display.laps_down
		}))
		.filter((total) => total.best_total_ms !== null)
		.sort(compareBestTotals);
	return {
		driver_uuid: entries.findLast(({ row }) => row.driver_uuid)?.row.driver_uuid ?? null,
		driver_name: latest.row.driver_name,
		class_name: latest.row.class_name,
		total_points: sum(entries.map((entry) => entry.points)),
		best_position: Math.min(...entries.map((entry) => entry.display.position)),
		best_total_ms: best?.best_total_ms ?? null,
		best_total_laps: best?.best_total_laps ?? null,
		best_total_full_distance: best?.best_total_full_distance ?? false,
		best_lap_ms: minOrNull(entries.flatMap(({ row }) => row.best_lap_ms ?? [])),
		median_lap_ms: roundedMedian(entries.flatMap(({ row }) => timedLaps(row.lap_times_ms ?? []))),
		finished: entries.some((entry) => entry.finished),
		rating: null,
		rating_delta: null
	};
}

/** Result page content of a submitted event, latest heat first. */
export function buildRxDisplayFromSubmission(results: SubmittedHeatRow[]): RxDisplay {
	const byHeat = Map.groupBy(results, (row) => parseHeatStageName(row.stage_name));
	const heats = [...byHeat]
		.flatMap(([number, rows]) =>
			number === null ? [] : [{ number, entries: rankSubmittedHeat(rows) }]
		)
		.sort((a, b) => b.number - a.number);

	const byDriver = Map.groupBy(
		heats.flatMap((heat) => heat.entries),
		({ row }) => row.driver_uuid ?? row.driver_name
	);
	const standings = addBestTotalGaps(
		[...byDriver.values()]
			.map(submittedStanding)
			.sort(compareStandings)
			.map(({ best_position: _, ...standing }) => standing)
	);
	return {
		standings,
		heats: heats.map(({ number, entries }) => ({
			number,
			entries: entries.map((entry) => entry.display)
		}))
	};
}
