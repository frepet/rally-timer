/** Types shared by the rallycross heat modules. */

/** One driver's raw data in one heat. */
export type HeatEntry = {
	driver_id: number;
	driver_name: string;
	class_id: number;
	class_name: string;
	tag: string;
	ts_ms: number;
	/** Had not finished when the heat was closed. A finish that is uploaded later still counts. */
	dnf: boolean;
	passes: number[];
	/** Finishing position when the order was entered by hand instead of timed. */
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
	/** Never together with `finished`. */
	dnf: boolean;
	manual_position: number | null;
};

/** A driver's place in the event. */
export type OverallStanding = {
	driver_id: number;
	driver_name: string;
	class_id: number;
	class_name: string;
	total_points: number;
	/** Best position in any heat, all classes together. */
	best_position: number;
	/** Best heat: most laps, then fastest time. Lapped finishes count with their lap total. */
	best_total_ms: number | null;
	best_total_laps: number | null;
	/** The best total covers the heat winner's lap count (false when lapped). */
	best_total_full_distance: boolean;
	best_lap_ms: number | null;
	/** Median of every lap driven in the event, out laps excluded. */
	median_lap_ms: number | null;
	heat_results: HeatResult[];
};

/** A standing as the leaderboard API returns it. */
export type OverallResult = OverallStanding & {
	driver_uuid: string;
	/** Rating before the event. */
	rating_before?: number | null;
};
