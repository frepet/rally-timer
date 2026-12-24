/** Row shapes the rallycross result pages render, live or submitted. */

export type RxHeatEntryDisplay = {
	driver_uuid: string | null;
	driver_name: string;
	class_name: string;
	position: number;
	dnf: boolean;
	/** Finishers: total time. DNF: time of the last completed lap. */
	total_ms: number | null;
	best_lap_ms: number | null;
	/** Completed laps; null for results stored without lap times. */
	lap_count: number | null;
	/** Laps behind the winner for a finisher; null when not finished or unknown. */
	laps_down: number | null;
	/** Median lap, out lap excluded; null when unknown. */
	median_lap_ms: number | null;
	/** Gap to the driver ahead when on the same lap count, else 0; null when unknown. */
	delta_ms: number | null;
	/** Rating change from this heat; null until ratings are applied. */
	rating_delta: number | null;
};

export type RxHeatDisplay = {
	number: number;
	entries: RxHeatEntryDisplay[];
};

export type RxLiveHeatDisplay = RxHeatDisplay & { required_laps: number };

export type RxStandingDisplay = {
	driver_uuid: string | null;
	driver_name: string;
	class_name: string;
	total_points: number;
	best_total_ms: number | null;
	/** Laps driven in the best total; null for results stored without lap times. */
	best_total_laps: number | null;
	/** False when the best total has fewer laps than its heat winner; true when unknown. */
	best_total_full_distance: boolean;
	/** Laps behind the best best-total; null without a best total. */
	best_total_laps_down: number | null;
	/** Gap to the fastest best-total on the same lap count; null without a best total. */
	best_total_delta_ms: number | null;
	best_lap_ms: number | null;
	median_lap_ms: number | null;
	/** Finished at least one heat, lapped or not; drivers who never finished are dimmed. */
	finished: boolean;
	/** Rating after the event and the change over the whole event; null until ratings are applied. */
	rating: number | null;
	rating_delta: number | null;
};

export type RxDisplay = {
	standings: RxStandingDisplay[];
	heats: RxHeatDisplay[];
};
