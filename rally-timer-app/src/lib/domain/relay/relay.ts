import { filterByCooldown } from '$lib/domain/rallycross/rallycross';
import { medianOf } from '$lib/domain/training/training';

// ---------------------------------------------------------------------------
// Relay race: teams share one lap count; drivers carry their own transponders.
//
// Rules (identical to a single rallycross heat unless noted):
// - Race lap 1 runs from the start signal to the team's first crossing and is
//   left out of best/median lap (the out lap).
// - Double reads of one tag closer than `cooldown_ms` are dropped.
// - Driver change: a teammate's crossing closer than `min_change_ms` to the
//   team's last accepted crossing is nullified (tire warming is allowed but
//   never counts). The first teammate crossing at or after the window starts
//   that driver's stint; it is not a lap. Their next crossing completes their
//   first lap, so the change window never counts towards any time.
// - The chequered flag falls when the first team completes `required_laps`;
//   every other team finishes at its next counted lap.
// - Teams rank by laps, then by when they crossed (elapsed since the start,
//   pit time included). Drive time is the sum of counted laps only.
// ---------------------------------------------------------------------------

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

/**
 * Every accepted lap and every crossing for one team, before the chequered
 * flag is applied. Passes outside [started_at, closed_at] and passes from tags
 * outside the team are ignored.
 */
export function teamTimeline(
	team: RelayTeamInput,
	passes: RelayPass[],
	rules: RelayRules
): { laps: RelayLap[]; crossings: RelayCrossing[] } {
	const driverByTag = new Map(team.members.map((m) => [m.tag, m.driver_id]));
	const byDriver = new Map<number, number[]>();
	for (const p of passes) {
		const driverId = driverByTag.get(p.tag);
		if (driverId === undefined) continue;
		if (p.timestamp < rules.started_at) continue;
		if (rules.closed_at !== null && p.timestamp > rules.closed_at) continue;
		const list = byDriver.get(driverId) ?? [];
		list.push(p.timestamp);
		byDriver.set(driverId, list);
	}

	const reads: { driver_id: number; timestamp: number }[] = [];
	for (const [driverId, timestamps] of byDriver) {
		for (const timestamp of filterByCooldown(timestamps, rules.cooldown_ms))
			reads.push({ driver_id: driverId, timestamp });
	}
	reads.sort((a, b) => a.timestamp - b.timestamp || a.driver_id - b.driver_id);

	const laps: RelayLap[] = [];
	const crossings: RelayCrossing[] = [];
	let active: number | null = null;
	// The team's last accepted crossing: where the current lap started, and
	// what the change window is measured from.
	let lastAccepted = rules.started_at;

	for (const read of reads) {
		if (active === null || read.driver_id === active) {
			laps.push({
				driver_id: read.driver_id,
				start_ms: lastAccepted,
				end_ms: read.timestamp,
				lap_ms: read.timestamp - lastAccepted,
				out_lap: active === null
			});
			crossings.push({ ...read, kind: 'lap' });
			active = read.driver_id;
			lastAccepted = read.timestamp;
		} else if (read.timestamp - lastAccepted < rules.min_change_ms) {
			crossings.push({ ...read, kind: 'nullified' });
		} else {
			crossings.push({ ...read, kind: 'stint_start' });
			active = read.driver_id;
			lastAccepted = read.timestamp;
		}
	}
	return { laps, crossings };
}

/** When the first team completes the required laps; null until someone has. */
export function relayFlagMs(teamLaps: RelayLap[][], requiredLaps: number): number | null {
	const finishes = teamLaps
		.filter((laps) => laps.length >= requiredLaps)
		.map((laps) => laps[requiredLaps - 1].end_ms);
	return finishes.length ? Math.min(...finishes) : null;
}

/** A team's counted laps: capped at the distance, or ended by its first lap after the flag. */
export function lapsUntilFinish(
	laps: RelayLap[],
	requiredLaps: number,
	flagMs: number | null
): { laps: RelayLap[]; finished: boolean } {
	const capped = laps.slice(0, requiredLaps);
	const flagLap = flagMs === null ? -1 : capped.findIndex((l) => l.end_ms >= flagMs);
	const counted = flagLap === -1 ? capped : capped.slice(0, flagLap + 1);
	return { laps: counted, finished: counted.length >= requiredLaps || flagLap !== -1 };
}

type LapStats = Pick<RelayDriverStats, 'lap_count' | 'best_lap_ms' | 'median_lap_ms'> & {
	drive_time_ms: number;
};

function lapStats(laps: RelayLap[]): LapStats {
	const timed = laps.filter((l) => !l.out_lap).map((l) => l.lap_ms);
	return {
		lap_count: laps.length,
		best_lap_ms: timed.length ? Math.min(...timed) : null,
		median_lap_ms: medianOf(timed),
		drive_time_ms: laps.reduce((sum, l) => sum + l.lap_ms, 0)
	};
}

type Unranked = Omit<RelayStanding, 'position' | 'gap_laps' | 'gap_ms'>;

export function relayComparator(a: Unranked, b: Unranked): number {
	if (a.finished !== b.finished) return a.finished ? -1 : 1;
	if (a.lap_count !== b.lap_count) return b.lap_count - a.lap_count;
	const aMs = a.elapsed_ms ?? Number.POSITIVE_INFINITY;
	const bMs = b.elapsed_ms ?? Number.POSITIVE_INFINITY;
	if (aMs !== bMs) return aMs - bMs;
	return a.team_name.localeCompare(b.team_name) || a.team_id - b.team_id;
}

function teamStanding(
	team: RelayTeamInput,
	timeline: { laps: RelayLap[]; crossings: RelayCrossing[] },
	rules: RelayRules,
	flagMs: number | null
): Unranked {
	const { laps, finished } = lapsUntilFinish(timeline.laps, rules.required_laps, flagMs);
	// Nothing after the team's finish counts: not laps, changes or nullified reads.
	const finishMs = finished ? laps[laps.length - 1].end_ms : Number.POSITIVE_INFINITY;
	const crossings = timeline.crossings.filter((c) => c.timestamp <= finishMs);
	const accepted = crossings.filter((c) => c.kind !== 'nullified');
	const stintStarts = crossings.filter((c) => c.kind === 'stint_start');

	const drivers: RelayDriverStats[] = team.members.map((m) => {
		const own = laps.filter((l) => l.driver_id === m.driver_id);
		const { drive_time_ms, ...stats } = lapStats(own);
		const startedRace = laps.length > 0 && laps[0].driver_id === m.driver_id ? 1 : 0;
		return {
			driver_id: m.driver_id,
			driver_name: m.driver_name,
			...stats,
			stints: startedRace + stintStarts.filter((c) => c.driver_id === m.driver_id).length,
			drive_time_ms,
			nullified_count: crossings.filter(
				(c) => c.kind === 'nullified' && c.driver_id === m.driver_id
			).length
		};
	});
	drivers.sort((a, b) => b.lap_count - a.lap_count || a.driver_name.localeCompare(b.driver_name));

	const elapsed = laps.length ? laps[laps.length - 1].end_ms - rules.started_at : null;
	return {
		team_id: team.team_id,
		team_name: team.team_name,
		color: team.color,
		...lapStats(laps),
		driver_changes: stintStarts.length,
		nullified_count: crossings.filter((c) => c.kind === 'nullified').length,
		elapsed_ms: elapsed,
		total_ms: finished ? elapsed : null,
		finished,
		dnf: !finished && rules.closed_at !== null,
		laps_down: finished ? rules.required_laps - laps.length : null,
		current_driver_id: accepted.length ? accepted[accepted.length - 1].driver_id : null,
		drivers
	};
}

export function relayStatus(
	rules: Pick<RelayRules, 'started_at' | 'closed_at'> | null,
	standings: Pick<RelayStanding, 'finished'>[]
): RelayStatus {
	if (rules === null) return 'not_started';
	if (rules.closed_at !== null) return 'closed';
	if (standings.length > 0 && standings.every((s) => s.finished)) return 'finished';
	return 'running';
}

/**
 * Full race result. Pass `rules = null` for a race that has not started: every
 * team is listed with empty statistics.
 */
export function buildRelayRace(
	teams: RelayTeamInput[],
	passes: RelayPass[],
	rules: RelayRules | null
): RelayRace {
	const effective: RelayRules = rules ?? {
		started_at: Number.POSITIVE_INFINITY,
		closed_at: null,
		required_laps: 1,
		cooldown_ms: 0,
		min_change_ms: 0
	};
	const timelines = teams.map((team) => teamTimeline(team, passes, effective));
	const flagMs = relayFlagMs(
		timelines.map((t) => t.laps),
		effective.required_laps
	);
	const unranked = teams
		.map((team, i) => teamStanding(team, timelines[i], effective, flagMs))
		.sort(relayComparator);

	const leader = unranked[0];
	const standings: RelayStanding[] = unranked.map((s, i) => ({
		...s,
		position: i + 1,
		gap_laps: leader.lap_count - s.lap_count,
		gap_ms:
			leader.lap_count === s.lap_count && s.elapsed_ms !== null && leader.elapsed_ms !== null
				? s.elapsed_ms - leader.elapsed_ms
				: null
	}));
	return { status: relayStatus(rules, standings), flag_ms: flagMs, standings };
}

// ---------------------------------------------------------------------------
// Team colours: new teams default to a random unused colour, named after it.
// ---------------------------------------------------------------------------

export const RELAY_TEAM_COLORS = [
	{ key: 'red', hex: '#dc2626' },
	{ key: 'blue', hex: '#2563eb' },
	{ key: 'green', hex: '#16a34a' },
	{ key: 'yellow', hex: '#eab308' },
	{ key: 'orange', hex: '#ea580c' },
	{ key: 'purple', hex: '#9333ea' },
	{ key: 'pink', hex: '#db2777' },
	{ key: 'cyan', hex: '#0891b2' },
	{ key: 'black', hex: '#1f2937' },
	{ key: 'white', hex: '#e5e7eb' },
	{ key: 'brown', hex: '#92400e' },
	{ key: 'gray', hex: '#6b7280' }
] as const;

export type RelayColorKey = (typeof RELAY_TEAM_COLORS)[number]['key'];

/** A random colour no team uses yet (by hex); any colour once all are taken. */
export function pickTeamColor(
	usedHex: string[],
	random: () => number = Math.random
): (typeof RELAY_TEAM_COLORS)[number] {
	const used = new Set(usedHex.map((h) => h.toLowerCase()));
	const free = RELAY_TEAM_COLORS.filter((c) => !used.has(c.hex));
	const pool = free.length ? free : RELAY_TEAM_COLORS;
	return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}

// ---------------------------------------------------------------------------
// Race administration rules
// ---------------------------------------------------------------------------

export type RelaySetup = {
	gate_id: string | null;
	started_at: number | null;
	closed_at: number | null;
};

/** Race rules lock at the start; the gate can still be swapped (hardware failure). */
export function relayConfigChangeError(
	setup: RelaySetup,
	patch: { cooldown_ms?: number; required_laps?: number; min_change_ms?: number }
): string | null {
	const rulesChanged =
		patch.cooldown_ms !== undefined ||
		patch.required_laps !== undefined ||
		patch.min_change_ms !== undefined;
	if (rulesChanged && setup.started_at !== null) return 'Race rules cannot change after the start';
	return null;
}

export type RelayStartBlocker = 'started' | 'no_gate' | 'no_teams' | 'empty_team';

export function relayStartBlocker(
	setup: RelaySetup,
	teamSizes: number[]
): RelayStartBlocker | null {
	if (setup.started_at !== null) return 'started';
	if (setup.gate_id === null) return 'no_gate';
	if (teamSizes.length === 0) return 'no_teams';
	if (teamSizes.some((n) => n === 0)) return 'empty_team';
	return null;
}

const START_ERRORS: Record<RelayStartBlocker, string> = {
	started: 'The race has already started',
	no_gate: 'Assign a gate before starting',
	no_teams: 'Add at least one team before starting',
	empty_team: 'Every team needs at least one driver'
};

export function relayStartError(setup: RelaySetup, teamSizes: number[]): string | null {
	const blocker = relayStartBlocker(setup, teamSizes);
	return blocker === null ? null : START_ERRORS[blocker];
}

export function relayEndError(setup: RelaySetup): string | null {
	if (setup.started_at === null) return 'The race has not started';
	if (setup.closed_at !== null) return 'The race has already ended';
	return null;
}

export function relayResumeError(setup: RelaySetup): string | null {
	if (setup.closed_at === null) return 'The race has not ended';
	return null;
}

export function relayResetError(setup: RelaySetup): string | null {
	if (setup.started_at === null) return 'The race has not started';
	return null;
}

/** Teams can always be emptied and removed; a team with drivers only before the start. */
export function relayTeamDeleteError(setup: RelaySetup, memberCount: number): string | null {
	if (setup.started_at !== null && memberCount > 0)
		return 'Move the team’s drivers to another team before deleting it';
	return null;
}

/**
 * When an ended race closes: now, or the latest pass if a gate clock runs
 * ahead of the server, so no pass already shown is cut off.
 */
export function relayCloseAt(nowMs: number, latestPassMs: number | null): number {
	return latestPassMs === null ? nowMs : Math.max(nowMs, latestPassMs);
}

/** Event participants not placed in any team (their crossings never count). */
export function unassignedDrivers<T extends { id: number; active: boolean }>(
	drivers: T[],
	teams: { members: { driver_id: number }[] }[]
): T[] {
	const placed = new Set(teams.flatMap((t) => t.members.map((m) => m.driver_id)));
	return drivers.filter((d) => d.active && !placed.has(d.id));
}
