import { countLaps } from '$lib/domain/common/chequeredFlag';
import { minOrNull, roundedMedian, sum } from '$lib/domain/common/stats';

import type {
	RelayCrossing,
	RelayCrossingKind,
	RelayDriverStats,
	RelayLap,
	RelayMember,
	RelayRules,
	RelayStanding,
	RelayTeamInput
} from './race';
import type { TeamTimeline } from './timeline';

type LapStats = Pick<
	RelayDriverStats,
	'lap_count' | 'best_lap_ms' | 'median_lap_ms' | 'drive_time_ms'
>;

function lapStats(laps: RelayLap[]): LapStats {
	const timed = laps.filter((l) => !l.out_lap).map((l) => l.lap_ms);
	return {
		lap_count: laps.length,
		best_lap_ms: minOrNull(timed),
		median_lap_ms: roundedMedian(timed),
		drive_time_ms: sum(laps.map((l) => l.lap_ms))
	};
}

function countCrossings(crossings: RelayCrossing[], kind: RelayCrossingKind): number {
	return crossings.filter((c) => c.kind === kind).length;
}

/** One driver's share of the team's counted laps and crossings. */
function driverStats(
	member: RelayMember,
	laps: RelayLap[],
	crossings: RelayCrossing[]
): RelayDriverStats {
	const ownCrossings = crossings.filter((c) => c.driver_id === member.driver_id);
	const startedRace = laps[0]?.driver_id === member.driver_id;
	return {
		driver_id: member.driver_id,
		driver_name: member.driver_name,
		...lapStats(laps.filter((l) => l.driver_id === member.driver_id)),
		stints: countCrossings(ownCrossings, 'stint_start') + (startedRace ? 1 : 0),
		nullified_count: countCrossings(ownCrossings, 'nullified')
	};
}

type UnrankedStanding = Omit<RelayStanding, 'position' | 'gap_laps' | 'gap_ms'>;

export function relayComparator(a: UnrankedStanding, b: UnrankedStanding): number {
	if (a.finished !== b.finished) return a.finished ? -1 : 1;
	if (a.lap_count !== b.lap_count) return b.lap_count - a.lap_count;
	const aMs = a.elapsed_ms ?? Number.POSITIVE_INFINITY;
	const bMs = b.elapsed_ms ?? Number.POSITIVE_INFINITY;
	if (aMs !== bMs) return aMs - bMs;
	return a.team_name.localeCompare(b.team_name) || a.team_id - b.team_id;
}

/** A team's result with everything but its place among the other teams. */
export function teamStanding(
	team: RelayTeamInput,
	timeline: TeamTimeline,
	rules: RelayRules,
	flagMs: number | null
): UnrankedStanding {
	const lapEnds = timeline.laps.map((lap) => lap.end_ms);
	const { count, finished } = countLaps(lapEnds, rules.required_laps, flagMs);
	const laps = timeline.laps.slice(0, count);
	// Nothing after the team's finish counts: not laps, changes or nullified reads.
	const finishMs = finished ? laps[laps.length - 1].end_ms : Number.POSITIVE_INFINITY;
	const crossings = timeline.crossings.filter((c) => c.timestamp <= finishMs);
	const accepted = crossings.filter((c) => c.kind !== 'nullified');

	const drivers = team.members
		.map((member) => driverStats(member, laps, crossings))
		.sort((a, b) => b.lap_count - a.lap_count || a.driver_name.localeCompare(b.driver_name));

	const elapsed = laps.length ? laps[laps.length - 1].end_ms - rules.started_at : null;
	return {
		team_id: team.team_id,
		team_name: team.team_name,
		color: team.color,
		...lapStats(laps),
		driver_changes: countCrossings(crossings, 'stint_start'),
		nullified_count: countCrossings(crossings, 'nullified'),
		elapsed_ms: elapsed,
		total_ms: finished ? elapsed : null,
		finished,
		dnf: !finished && rules.closed_at !== null,
		laps_down: finished ? rules.required_laps - laps.length : null,
		current_driver_id: accepted.at(-1)?.driver_id ?? null,
		drivers
	};
}

/** Orders the teams and measures their gaps to the leader. */
export function rankTeams(teams: UnrankedStanding[]): RelayStanding[] {
	const sorted = [...teams].sort(relayComparator);
	const leader = sorted[0];
	return sorted.map((team, i) => ({
		...team,
		position: i + 1,
		gap_laps: leader.lap_count - team.lap_count,
		gap_ms:
			leader.lap_count === team.lap_count && team.elapsed_ms !== null && leader.elapsed_ms !== null
				? team.elapsed_ms - leader.elapsed_ms
				: null
	}));
}
