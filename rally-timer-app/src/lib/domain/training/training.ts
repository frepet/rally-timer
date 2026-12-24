import { filterByCooldown } from '$lib/domain/common/passes';
import { meanRssi, rssiDelta } from '$lib/domain/common/rssi';
import { minOrNull, roundedMedian } from '$lib/domain/common/stats';

export type TrainingPass = {
	gate_event_id: number;
	timestamp: number;
	rssi: number | null;
};

export type TrainingLap = {
	gate_event_id: number;
	timestamp: number;
	lap_ms: number;
	rssi: number | null;
	/** RSSI minus the event-wide average over all drivers' passes; set by buildTrainingLeaderboard. */
	rssi_delta?: number | null;
};

export type TrainingDriverInput = {
	driver_id: number;
	driver_name: string;
	class_id: number | null;
	class_name: string | null;
	tag: string;
	passes: TrainingPass[];
};

export type TrainingDriverResult = {
	driver_id: number;
	driver_name: string;
	class_id: number | null;
	class_name: string | null;
	tag: string;
	lap_count: number;
	best_lap_ms: number | null;
	median_lap_ms: number | null;
	last_lap_ms: number | null;
	last_pass_ms: number | null;
	laps: TrainingLap[];
};

const passTime = (pass: TrainingPass): number => pass.timestamp;

/**
 * Computes laps from a list of passes at a single gate. The first surviving
 * pass starts the clock; each subsequent pass yields one lap (delta to the
 * previous pass). Each lap is attributed to the pass that *ended* it. Without
 * that pass, its time is part of the next lap, as after a false read.
 */
export function computeTrainingLaps(passes: TrainingPass[], cooldownMs: number): TrainingLap[] {
	const kept = filterByCooldown(passes, cooldownMs, passTime);
	return kept.slice(1).map((pass, i) => ({ ...pass, lap_ms: pass.timestamp - kept[i].timestamp }));
}

/** 1-based number of the first lap matching the best lap time, or null when there are no laps. */
export function bestLapNumber(laps: TrainingLap[], bestLapMs: number | null): number | null {
	if (bestLapMs === null) return null;
	const index = laps.findIndex((lap) => lap.lap_ms === bestLapMs);
	return index === -1 ? null : index + 1;
}

export function computeTrainingDriverResult(
	driver: TrainingDriverInput,
	cooldownMs: number
): TrainingDriverResult {
	const laps = computeTrainingLaps(driver.passes, cooldownMs);
	const lapTimes = laps.map((l) => l.lap_ms);
	return {
		driver_id: driver.driver_id,
		driver_name: driver.driver_name,
		class_id: driver.class_id,
		class_name: driver.class_name,
		tag: driver.tag,
		lap_count: laps.length,
		best_lap_ms: minOrNull(lapTimes),
		median_lap_ms: roundedMedian(lapTimes),
		last_lap_ms: lapTimes.at(-1) ?? null,
		last_pass_ms: driver.passes.length ? Math.max(...driver.passes.map(passTime)) : null,
		laps
	};
}

/** Best lap, then most laps, then name; drivers without a lap last. */
export function compareTrainingResults(a: TrainingDriverResult, b: TrainingDriverResult): number {
	const byName = a.driver_name.localeCompare(b.driver_name);
	if (a.best_lap_ms === null || b.best_lap_ms === null) {
		return (a.best_lap_ms === null ? 1 : 0) - (b.best_lap_ms === null ? 1 : 0) || byName;
	}
	return a.best_lap_ms - b.best_lap_ms || b.lap_count - a.lap_count || byName;
}

export function buildTrainingLeaderboard(
	drivers: TrainingDriverInput[],
	cooldownMs: number
): TrainingDriverResult[] {
	// The gate is moved between events, so "typical" signal is per event.
	const eventMean = meanRssi(
		drivers.flatMap((d) => filterByCooldown(d.passes, cooldownMs, passTime).map((p) => p.rssi))
	);
	const results = drivers.map((d) => {
		const result = computeTrainingDriverResult(d, cooldownMs);
		return {
			...result,
			laps: result.laps.map((lap) => ({ ...lap, rssi_delta: rssiDelta(lap.rssi, eventMean) }))
		};
	});
	return results.sort(compareTrainingResults);
}
