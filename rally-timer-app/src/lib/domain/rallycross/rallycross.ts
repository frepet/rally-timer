import { positionToPoints } from '$lib/domain/common/scoring';
import { medianOf } from '$lib/domain/training/training';

// ---------------------------------------------------------------------------
// Shared input/output types
// ---------------------------------------------------------------------------

export type RallycrossDriverInput = {
	driver_id: number;
	driver_name: string;
	class_id: number;
	class_name: string;
	tag: string;
	start_ms: number | null;
	passes: number[];
};

export type RallycrossDriverResult = {
	driver_id: number;
	driver_name: string;
	class_id: number;
	class_name: string;
	tag: string;
	lap_count: number;
	last_lap_ms: number | null;
	best_lap_ms: number | null;
	total_ms: number | null;
	last_pass_ms: number | null;
	laps: number[];
};

// ---------------------------------------------------------------------------
// Heat-based types
// ---------------------------------------------------------------------------

export type HeatEntry = {
	driver_id: number;
	driver_name: string;
	class_id: number;
	class_name: string;
	tag: string;
	ts_ms: number;
	dnf: boolean;
	dnf_time_ms: number | null;
	passes: number[];
	manual_position: number | null;
};

export type HeatResult = {
	driver_id: number;
	driver_name: string;
	class_id: number;
	class_name: string;
	tag: string;
	heat_number: number;
	laps: number[];
	lap_count: number;
	total_ms: number | null;
	best_lap_ms: number | null;
	finished: boolean;
	/** Laps behind the winner for a finisher (0 = full distance); null when not finished. */
	laps_down: number | null;
	dnf: boolean;
	dnf_time_ms: number | null;
	manual_position: number | null;
};

export type OverallResult = {
	driver_id: number;
	driver_name: string;
	class_id: number;
	class_name: string;
	driver_uuid: string;
	/** Rating before the event; only set by the leaderboard API. */
	rating_before?: number | null;
	total_points: number;
	/** Best heat: most laps, then fastest time. Lapped finishes count with their lap total. */
	best_total_ms: number | null;
	best_total_laps: number | null;
	/** The best total covers the heat winner's lap count (false when lapped). */
	best_total_full_distance: boolean;
	best_lap_ms: number | null;
	/** Median of every lap driven in the event, out laps excluded. */
	median_lap_ms: number | null;
	best_heat_number: number | null;
	heat_results: HeatResult[];
};

export type SubmissionRow = {
	driver_uuid: string;
	driver_name: string;
	class_id: number;
	class_name: string;
	stage_name: string;
	elapsed_ms: number | null;
	best_lap_ms: number | null;
	dnf: boolean;
	/** 1-based finishing position within the heat. */
	heat_position: number;
	/** Every lap driven in the heat, out lap first. */
	lap_times_ms: number[];
};

// ---------------------------------------------------------------------------
// Low-level helpers (unchanged)
// ---------------------------------------------------------------------------

export function filterByCooldown(passes: number[], cooldownMs: number): number[] {
	if (passes.length === 0) return [];
	const sorted = [...passes].sort((a, b) => a - b);
	const kept: number[] = [sorted[0]];
	for (let i = 1; i < sorted.length; i++) {
		if (sorted[i] - kept[kept.length - 1] >= cooldownMs) kept.push(sorted[i]);
	}
	return kept;
}

export function computeLaps(passes: number[], startedAt: number, cooldownMs: number): number[] {
	const valid = passes.filter((p) => p >= startedAt);
	const kept = filterByCooldown(valid, cooldownMs);
	if (kept.length === 0) return [];
	const laps: number[] = [kept[0] - startedAt];
	for (let i = 1; i < kept.length; i++) laps.push(kept[i] - kept[i - 1]);
	return laps;
}

// ---------------------------------------------------------------------------
// Legacy per-driver result (live leaderboard without heats)
// ---------------------------------------------------------------------------

export function computeDriverResult(
	driver: RallycrossDriverInput,
	cooldownMs: number
): RallycrossDriverResult {
	if (driver.start_ms === null) {
		return {
			driver_id: driver.driver_id,
			driver_name: driver.driver_name,
			class_id: driver.class_id,
			class_name: driver.class_name,
			tag: driver.tag,
			lap_count: 0,
			last_lap_ms: null,
			best_lap_ms: null,
			total_ms: null,
			last_pass_ms: null,
			laps: []
		};
	}
	const laps = computeLaps(driver.passes, driver.start_ms, cooldownMs);
	const best = laps.length ? Math.min(...laps) : null;
	const last = laps.length ? laps[laps.length - 1] : null;
	const total = laps.length ? laps.reduce((a, b) => a + b, 0) : null;
	const lastPass = laps.length ? driver.start_ms + (total ?? 0) : null;
	return {
		driver_id: driver.driver_id,
		driver_name: driver.driver_name,
		class_id: driver.class_id,
		class_name: driver.class_name,
		tag: driver.tag,
		lap_count: laps.length,
		last_lap_ms: last,
		best_lap_ms: best,
		total_ms: total,
		last_pass_ms: lastPass,
		laps
	};
}

export function buildRallycrossLeaderboard(
	drivers: RallycrossDriverInput[],
	cooldownMs: number
): RallycrossDriverResult[] {
	const results = drivers.map((d) => computeDriverResult(d, cooldownMs));
	return results.sort((a, b) => {
		const aBest = a.best_lap_ms;
		const bBest = b.best_lap_ms;
		if (aBest == null && bBest == null) return a.driver_name.localeCompare(b.driver_name);
		if (aBest == null) return 1;
		if (bBest == null) return -1;
		if (aBest !== bBest) return aBest - bBest;
		if (a.lap_count !== b.lap_count) return b.lap_count - a.lap_count;
		return a.driver_name.localeCompare(b.driver_name);
	});
}

// ---------------------------------------------------------------------------
// Heat-based domain
// ---------------------------------------------------------------------------

/** Absolute timestamps at which each lap ended. */
function lapEndTimes(startMs: number, laps: number[]): number[] {
	let t = startMs;
	return laps.map((lap) => (t += lap));
}

/**
 * When the chequered flag falls: the moment the first racing driver completes the
 * required laps. Every other driver's heat ends at their next crossing after it.
 * Null while nobody has completed the distance.
 */
export function chequeredFlagMs(
	entries: Pick<HeatEntry, 'ts_ms' | 'dnf' | 'passes' | 'manual_position'>[],
	requiredLaps: number,
	cooldownMs: number
): number | null {
	const finishTimes = entries
		.filter((e) => !e.dnf && e.manual_position === null)
		.map((e) => lapEndTimes(e.ts_ms, computeLaps(e.passes, e.ts_ms, cooldownMs)))
		.filter((ends) => ends.length >= requiredLaps)
		.map((ends) => ends[requiredLaps - 1]);
	return finishTimes.length ? Math.min(...finishTimes) : null;
}

export function computeHeatResult(
	entry: HeatEntry,
	heatNumber: number,
	requiredLaps: number,
	cooldownMs: number,
	flagMs: number | null = null
): HeatResult {
	if (entry.manual_position !== null) {
		return {
			driver_id: entry.driver_id,
			driver_name: entry.driver_name,
			class_id: entry.class_id,
			class_name: entry.class_name,
			tag: entry.tag,
			heat_number: heatNumber,
			laps: [],
			lap_count: 0,
			total_ms: null,
			best_lap_ms: null,
			finished: true,
			laps_down: null,
			dnf: false,
			dnf_time_ms: null,
			manual_position: entry.manual_position
		};
	}
	// A driver stops accumulating laps once the required number is reached, or at
	// the first crossing after the chequered flag (the leader finishing).
	const allLaps = computeLaps(entry.passes, entry.ts_ms, cooldownMs).slice(0, requiredLaps);
	const flagLap =
		flagMs === null ? -1 : lapEndTimes(entry.ts_ms, allLaps).findIndex((t) => t >= flagMs);
	const laps = flagLap === -1 ? allLaps : allLaps.slice(0, flagLap + 1);
	const finished = laps.length >= requiredLaps || flagLap !== -1;
	const total = finished ? laps.reduce((a, b) => a + b, 0) : null;
	// Exclude the first lap (out lap) from best_lap_ms
	const best = laps.length > 1 ? Math.min(...laps.slice(1)) : null;
	return {
		driver_id: entry.driver_id,
		driver_name: entry.driver_name,
		class_id: entry.class_id,
		class_name: entry.class_name,
		tag: entry.tag,
		heat_number: heatNumber,
		laps,
		lap_count: laps.length,
		total_ms: total,
		best_lap_ms: best,
		finished,
		laps_down: finished ? requiredLaps - laps.length : null,
		dnf: entry.dnf,
		dnf_time_ms: entry.dnf_time_ms,
		manual_position: null
	};
}

/** Time of the last completed lap: the final time for a driver who did not finish. */
export function heatElapsedMs(r: Pick<HeatResult, 'laps'>): number | null {
	return r.laps.length ? r.laps.reduce((a, b) => a + b, 0) : null;
}

export function heatResultComparator(a: HeatResult, b: HeatResult): number {
	// 1. Finishers first: most laps (lapped drivers finish behind), then time
	if (a.finished && b.finished) {
		if (a.manual_position !== null && b.manual_position !== null)
			return a.manual_position - b.manual_position;
		if (a.lap_count !== b.lap_count) return b.lap_count - a.lap_count;
		return (a.total_ms ?? 0) - (b.total_ms ?? 0);
	}
	if (a.finished) return -1;
	if (b.finished) return 1;

	// 2. Everyone else (DNF or still running): most finished laps first, then the
	// time of the last completed lap. No time penalty is added for a DNF.
	if (a.lap_count !== b.lap_count) return b.lap_count - a.lap_count;
	const aMs = heatElapsedMs(a);
	const bMs = heatElapsedMs(b);
	if (aMs !== null && bMs !== null && aMs !== bMs) return aMs - bMs;
	return a.driver_name.localeCompare(b.driver_name);
}

export function buildHeatLeaderboard(
	entries: HeatEntry[],
	heatNumber: number,
	requiredLaps: number,
	cooldownMs: number
): HeatResult[] {
	const flagMs = chequeredFlagMs(entries, requiredLaps, cooldownMs);
	const results = entries.map((e) =>
		computeHeatResult(e, heatNumber, requiredLaps, cooldownMs, flagMs)
	);
	return results.sort(heatResultComparator);
}

/** Returns driver_id → points for one heat, ranked overall (all classes together). */
export function computeHeatPoints(heatResults: HeatResult[]): Map<number, number> {
	const sorted = [...heatResults].sort(heatResultComparator);
	const n = sorted.length;
	const points = new Map<number, number>();
	sorted.forEach((r, i) => points.set(r.driver_id, positionToPoints(i + 1, n)));
	return points;
}

export function buildOverallLeaderboard(allHeatResults: HeatResult[]): OverallResult[] {
	const map = new Map<number, OverallResult>();

	for (const r of allHeatResults) {
		if (!map.has(r.driver_id)) {
			map.set(r.driver_id, {
				driver_id: r.driver_id,
				driver_name: r.driver_name,
				class_id: r.class_id,
				class_name: r.class_name,
				driver_uuid: '',
				total_points: 0,
				best_total_ms: null,
				best_total_laps: null,
				best_total_full_distance: false,
				best_lap_ms: null,
				median_lap_ms: null,
				best_heat_number: null,
				heat_results: []
			});
		}
		const entry = map.get(r.driver_id)!;
		entry.heat_results.push(r);

		if (r.finished && !r.dnf && r.total_ms !== null && isBetterTotal(r, entry)) {
			entry.best_total_ms = r.total_ms;
			entry.best_total_laps = r.lap_count;
			entry.best_total_full_distance = r.laps_down === 0;
			entry.best_heat_number = r.heat_number;
		}

		if (r.best_lap_ms !== null) {
			if (entry.best_lap_ms === null || r.best_lap_ms < entry.best_lap_ms) {
				entry.best_lap_ms = r.best_lap_ms;
			}
		}
	}

	// Accumulate per-class points across heats
	const byHeat = new Map<number, HeatResult[]>();
	for (const r of allHeatResults) {
		const bucket = byHeat.get(r.heat_number) ?? [];
		bucket.push(r);
		byHeat.set(r.heat_number, bucket);
	}
	for (const heatResults of byHeat.values()) {
		for (const [driverId, pts] of computeHeatPoints(heatResults)) {
			const entry = map.get(driverId);
			if (entry) entry.total_points += pts;
		}
	}

	for (const entry of map.values()) {
		entry.median_lap_ms = medianOf(entry.heat_results.flatMap((r) => r.laps.slice(1)));
	}

	return [...map.values()].sort((a, b) => {
		if (a.total_points !== b.total_points) return b.total_points - a.total_points;
		return compareBestTotals(a, b) || a.driver_name.localeCompare(b.driver_name);
	});
}

type BestTotal = { best_total_ms: number | null; best_total_laps: number | null };

/** More laps first, then faster time; no best total sorts last. */
export function compareBestTotals(a: BestTotal, b: BestTotal): number {
	if (a.best_total_ms === null || b.best_total_ms === null) {
		return (a.best_total_ms === null ? 1 : 0) - (b.best_total_ms === null ? 1 : 0);
	}
	const byLaps = (b.best_total_laps ?? 0) - (a.best_total_laps ?? 0);
	return byLaps !== 0 ? byLaps : a.best_total_ms - b.best_total_ms;
}

function isBetterTotal(r: HeatResult, current: BestTotal): boolean {
	return (
		compareBestTotals({ best_total_ms: r.total_ms, best_total_laps: r.lap_count }, current) < 0
	);
}

export function suggestNextHeatGroups(
	standings: Pick<
		OverallResult,
		'driver_id' | 'class_name' | 'heat_results' | 'best_total_ms' | 'best_total_laps'
	>[],
	maxPerHeat: number
): number[][] {
	const sorted = [...standings].sort((a, b) => {
		if (a.class_name !== b.class_name) return a.class_name.localeCompare(b.class_name);
		if (a.heat_results.length !== b.heat_results.length)
			return a.heat_results.length - b.heat_results.length;
		return compareBestTotals(a, b);
	});
	const groups: number[][] = [];
	for (let i = 0; i < sorted.length; i += maxPerHeat) {
		groups.push(sorted.slice(i, i + maxPerHeat).map((s) => s.driver_id));
	}
	return groups;
}

/** Returns all HeatResults for one heat number, collected from the leaderboard and sorted. */
export function getHeatResults(leaderboard: OverallResult[], heatNumber: number): HeatResult[] {
	return leaderboard
		.flatMap((d) => d.heat_results)
		.filter((r) => r.heat_number === heatNumber)
		.sort(heatResultComparator);
}

// Converts per-heat results into championship submission rows — one row per
// driver per heat. elapsed_ms is the real heat time (lapped finishers cover fewer
// laps), so rankings must use heat_position, never elapsed_ms. Results must be
// pre-sorted by heatResultComparator within each heat (as buildHeatLeaderboard
// returns them).
export function buildRallycrossSubmission(
	heatResults: Array<HeatResult & { driver_uuid: string }>
): SubmissionRow[] {
	// Group by heat, preserving order (each group is already sorted by comparator)
	const byHeat = new Map<number, Array<HeatResult & { driver_uuid: string }>>();
	for (const r of heatResults) {
		const arr = byHeat.get(r.heat_number) ?? [];
		arr.push(r);
		byHeat.set(r.heat_number, arr);
	}

	const rows: SubmissionRow[] = [];
	for (const results of byHeat.values()) {
		results.forEach((r, i) => {
			rows.push({
				driver_uuid: r.driver_uuid,
				driver_name: r.driver_name,
				class_id: r.class_id,
				class_name: r.class_name,
				stage_name: `Rallycross heat ${r.heat_number}`,
				elapsed_ms: r.finished ? r.total_ms : null,
				best_lap_ms: r.best_lap_ms,
				dnf: r.dnf,
				heat_position: i + 1,
				lap_times_ms: r.laps
			});
		});
	}
	return rows;
}
