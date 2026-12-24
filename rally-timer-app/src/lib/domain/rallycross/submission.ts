import type { HeatResult } from './heat';

export type RallycrossSubmissionRow = {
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

// Submitted heats are stored as stages; the name is what marks them as heats.
const HEAT_STAGE_PREFIX = 'Rallycross heat ';
const HEAT_STAGE_PATTERN = new RegExp(`^${HEAT_STAGE_PREFIX}(\\d+)$`);

export function heatStageName(heatNumber: number): string {
	return `${HEAT_STAGE_PREFIX}${heatNumber}`;
}

/** The heat number behind a stored stage name; null when it is not a heat. */
export function parseHeatStageName(stageName: string): number | null {
	const match = HEAT_STAGE_PATTERN.exec(stageName);
	return match === null ? null : Number(match[1]);
}

/**
 * Whether saved results are ranked and shown as heats. The stage names tell, because
 * the event type was not saved with the oldest submissions.
 */
export function isRallycrossSubmission(results: { stage_name: string }[]): boolean {
	return results.some((r) => parseHeatStageName(r.stage_name) !== null);
}

/**
 * Converts per-heat results into championship submission rows — one row per
 * driver per heat. elapsed_ms is the real heat time (lapped finishers cover fewer
 * laps), so rankings must use heat_position, never elapsed_ms. Results must be
 * pre-sorted by heatResultComparator within each heat (as buildHeatLeaderboard
 * returns them).
 */
export function buildRallycrossSubmission(
	heatResults: Array<HeatResult & { driver_uuid: string }>
): RallycrossSubmissionRow[] {
	return [...Map.groupBy(heatResults, (r) => r.heat_number).values()].flatMap((results) =>
		results.map((r, i) => ({
			driver_uuid: r.driver_uuid,
			driver_name: r.driver_name,
			class_id: r.class_id,
			class_name: r.class_name,
			stage_name: heatStageName(r.heat_number),
			elapsed_ms: r.finished ? r.total_ms : null,
			best_lap_ms: r.best_lap_ms,
			dnf: r.dnf,
			heat_position: i + 1,
			lap_times_ms: r.laps
		}))
	);
}
