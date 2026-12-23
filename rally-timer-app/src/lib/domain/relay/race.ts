/**
 * Relay race: teams share one lap count; drivers carry their own transponders.
 *
 * Rules (identical to a single rallycross heat unless noted):
 * - Race lap 1 runs from the start signal to the team's first crossing and is
 *   left out of best/median lap (the out lap).
 * - Double reads of one tag closer than `cooldown_ms` are dropped.
 * - Driver change: a teammate's crossing closer than `min_change_ms` to the
 *   team's last accepted crossing is nullified (tire warming is allowed but
 *   never counts). The first teammate crossing at or after the window starts
 *   that driver's stint; it is not a lap. Their next crossing completes their
 *   first lap, so the change window never counts towards any time.
 * - The chequered flag falls when the first team completes `required_laps`;
 *   every other team finishes at its next counted lap.
 * - Teams rank by laps, then by when they crossed (elapsed since the start,
 *   pit time included). Drive time is the sum of counted laps only.
 */

export type RelayMember = { driver_id: number; driver_name: string; tag: string };

export type RelayTeamInput = {
	team_id: number;
	team_name: string;
	color: string;
	members: RelayMember[];
};

export type RelayPass = { tag: string; timestamp: number };

export type RelayRules = {
	started_at: number;
	closed_at: number | null;
	required_laps: number;
	cooldown_ms: number;
	min_change_ms: number;
};

export type RelayLap = {
	driver_id: number;
	start_ms: number;
	end_ms: number;
	lap_ms: number;
	/** The race's first lap (from the start signal); excluded from best/median. */
	out_lap: boolean;
};

export type RelayCrossingKind = 'lap' | 'stint_start' | 'nullified';

export type RelayCrossing = { driver_id: number; timestamp: number; kind: RelayCrossingKind };

export type RelayDriverStats = {
	driver_id: number;
	driver_name: string;
	lap_count: number;
	best_lap_ms: number | null;
	median_lap_ms: number | null;
	/** Times this driver took the car: the race start stint plus every change to them. */
	stints: number;
	/** Sum of counted laps (change windows never count). */
	drive_time_ms: number;
	nullified_count: number;
};

export type RelayStanding = {
	position: number;
	team_id: number;
	team_name: string;
	color: string;
	lap_count: number;
	best_lap_ms: number | null;
	median_lap_ms: number | null;
	driver_changes: number;
	drive_time_ms: number;
	nullified_count: number;
	/** Time from the start to the last counted crossing. */
	elapsed_ms: number | null;
	/** Elapsed time at the finish; null until the team has finished. */
	total_ms: number | null;
	finished: boolean;
	/** The race was ended before this team finished. */
	dnf: boolean;
	/** Laps short of the required distance for a finisher; null when not finished. */
	laps_down: number | null;
	/** Laps behind the team ranked first. */
	gap_laps: number;
	/** Time behind the team ranked first when on the same lap; null otherwise. */
	gap_ms: number | null;
	/** Driver of the team's last accepted crossing (who is out on track). */
	current_driver_id: number | null;
	drivers: RelayDriverStats[];
};

export type RelayStatus = 'not_started' | 'running' | 'finished' | 'closed';

export type RelayRace = {
	status: RelayStatus;
	flag_ms: number | null;
	standings: RelayStanding[];
};
