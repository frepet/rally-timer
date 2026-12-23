import { describe, expect, it } from 'vitest';

import {
	buildRelayRace,
	lapsUntilFinish,
	pickTeamColor,
	RELAY_TEAM_COLORS,
	relayCloseAt,
	relayConfigChangeError,
	relayEndError,
	relayFlagMs,
	type RelayPass,
	relayResetError,
	relayResumeError,
	type RelayRules,
	type RelayStanding,
	relayStartBlocker,
	relayStartError,
	relayStatus,
	relayTeamDeleteError,
	type RelayTeamInput,
	teamTimeline,
	unassignedDrivers
} from './relay';

const S = 1000; // seconds → ms
const START = 1_700_000_000_000;

function rules(over: Partial<RelayRules> = {}): RelayRules {
	return {
		started_at: START,
		closed_at: null,
		required_laps: 500,
		cooldown_ms: 5 * S,
		min_change_ms: 180 * S,
		...over
	};
}

/** Team `id` with drivers named by the given letters; tag = `${id}-${letter}`. */
function team(id: number, letters: string[], name = `Team ${id}`): RelayTeamInput {
	return {
		team_id: id,
		team_name: name,
		color: '#dc2626',
		members: letters.map((l, i) => ({
			driver_id: id * 100 + i,
			driver_name: l,
			tag: `${id}-${l}`
		}))
	};
}

/** Crossings for team `id`: [letter, seconds after start]. */
function passes(id: number, list: [string, number][]): RelayPass[] {
	return list.map(([l, sec]) => ({ tag: `${id}-${l}`, timestamp: START + sec * S }));
}

function only(race: ReturnType<typeof buildRelayRace>, teamId = 1): RelayStanding {
	const s = race.standings.find((x) => x.team_id === teamId);
	if (!s) throw new Error(`team ${teamId} missing`);
	return s;
}

function driver(s: RelayStanding, name: string) {
	const d = s.drivers.find((x) => x.driver_name === name);
	if (!d) throw new Error(`driver ${name} missing`);
	return d;
}

describe('teamTimeline', () => {
	it('counts the race start to the first crossing as the out lap', () => {
		const { laps } = teamTimeline(
			team(1, ['A']),
			passes(1, [
				['A', 40],
				['A', 70],
				['A', 101]
			]),
			rules()
		);
		expect(laps.map((l) => [l.lap_ms, l.out_lap])).toEqual([
			[40 * S, true],
			[30 * S, false],
			[31 * S, false]
		]);
	});

	it('drops double reads of one tag inside the cooldown', () => {
		const { laps, crossings } = teamTimeline(
			team(1, ['A']),
			passes(1, [
				['A', 40],
				['A', 41],
				['A', 44.9],
				['A', 70]
			]),
			rules()
		);
		expect(laps.map((l) => l.lap_ms)).toEqual([40 * S, 30 * S]);
		expect(crossings).toHaveLength(2);
	});

	it('handles the documented change example', () => {
		// A ends a lap at 1000 s; window 180 s. B at 1150 s is nullified, 1210 s
		// starts B's stint, 1260 s is B's first (regular) lap of 50 s.
		const { laps, crossings } = teamTimeline(
			team(1, ['A', 'B']),
			passes(1, [
				['A', 970],
				['A', 1000],
				['B', 1150],
				['B', 1210],
				['B', 1260]
			]),
			rules()
		);
		expect(crossings.map((c) => c.kind)).toEqual(['lap', 'lap', 'nullified', 'stint_start', 'lap']);
		expect(laps.at(-1)).toMatchObject({ driver_id: 101, lap_ms: 50 * S, out_lap: false });
		expect(laps.reduce((sum, l) => sum + l.lap_ms, 0)).toBe((970 + 30 + 50) * S);
	});

	it('allows a change exactly at the window and nullifies one millisecond earlier', () => {
		const base = passes(1, [['A', 30]]);
		const at = { tag: '1-B', timestamp: START + 30 * S + 180 * S };
		const early = { tag: '1-B', timestamp: START + 30 * S + 180 * S - 1 };
		expect(teamTimeline(team(1, ['A', 'B']), [...base, at], rules()).crossings[1].kind).toBe(
			'stint_start'
		);
		expect(teamTimeline(team(1, ['A', 'B']), [...base, early], rules()).crossings[1].kind).toBe(
			'nullified'
		);
	});

	it('keeps counting the outgoing driver while a teammate warms tyres', () => {
		const { laps, crossings } = teamTimeline(
			team(1, ['A', 'B']),
			passes(1, [
				['A', 30],
				['B', 45],
				['A', 60],
				['B', 75],
				['A', 90]
			]),
			rules()
		);
		expect(crossings.map((c) => c.kind)).toEqual(['lap', 'nullified', 'lap', 'nullified', 'lap']);
		expect(laps.every((l) => l.driver_id === 100)).toBe(true);
	});

	it('measures the window from the last accepted crossing, never from a nullified one', () => {
		// B's nullified crossing at 200 s does not restart the window: 211 s is
		// 181 s after A's last lap, so it starts B's stint.
		const { crossings } = teamTimeline(
			team(1, ['A', 'B']),
			passes(1, [
				['A', 30],
				['B', 200],
				['B', 211]
			]),
			rules()
		);
		expect(crossings.map((c) => c.kind)).toEqual(['lap', 'nullified', 'stint_start']);
	});

	it('applies the window to a change back to the previous driver', () => {
		const { crossings } = teamTimeline(
			team(1, ['A', 'B']),
			passes(1, [
				['A', 30],
				['B', 300], // stint start
				['A', 400], // 60 s after B's last lap → nullified
				['B', 340], // B lap
				['A', 600] // 260 s after B's last lap → stint start for A
			]),
			rules()
		);
		expect(crossings.map((c) => [c.timestamp - START, c.kind])).toEqual([
			[30 * S, 'lap'],
			[300 * S, 'stint_start'],
			[340 * S, 'lap'],
			[400 * S, 'nullified'],
			[600 * S, 'stint_start']
		]);
	});

	it('ignores passes before the start, after the close and from other tags', () => {
		const { laps } = teamTimeline(
			team(1, ['A']),
			[
				{ tag: '1-A', timestamp: START - 10 * S },
				{ tag: '2-A', timestamp: START + 20 * S },
				{ tag: 'UNKNOWN', timestamp: START + 25 * S },
				...passes(1, [
					['A', 30],
					['A', 60],
					['A', 90]
				])
			],
			rules({ closed_at: START + 60 * S })
		);
		expect(laps.map((l) => l.end_ms - START)).toEqual([30 * S, 60 * S]);
	});

	it('counts a pass exactly at the start and exactly at the close', () => {
		const { laps } = teamTimeline(
			team(1, ['A']),
			[
				{ tag: '1-A', timestamp: START },
				{ tag: '1-A', timestamp: START + 60 * S }
			],
			rules({ closed_at: START + 60 * S })
		);
		expect(laps.map((l) => l.lap_ms)).toEqual([0, 60 * S]);
	});

	it('sorts unordered input and breaks timestamp ties deterministically', () => {
		const list = passes(1, [
			['B', 30],
			['A', 30],
			['A', 60]
		]);
		const forward = teamTimeline(team(1, ['A', 'B']), list, rules());
		const reversed = teamTimeline(team(1, ['A', 'B']), [...list].reverse(), rules());
		expect(reversed).toEqual(forward);
		// Lower driver id (A) wins the tie and drives; B is nullified.
		expect(forward.crossings.map((c) => [c.driver_id, c.kind])).toEqual([
			[100, 'lap'],
			[101, 'nullified'],
			[100, 'lap']
		]);
	});

	it('the first team member to cross after the start signal is the starting driver', () => {
		const { crossings } = teamTimeline(
			team(1, ['A', 'B']),
			passes(1, [
				['B', 25],
				['A', 30],
				['B', 55]
			]),
			rules()
		);
		expect(crossings.map((c) => [c.driver_id, c.kind])).toEqual([
			[101, 'lap'],
			[100, 'nullified'],
			[101, 'lap']
		]);
	});

	it('with no change window a teammate crossing hands over immediately', () => {
		const { crossings } = teamTimeline(
			team(1, ['A', 'B']),
			passes(1, [
				['A', 30],
				['B', 31],
				['B', 61]
			]),
			rules({ min_change_ms: 0 })
		);
		expect(crossings.map((c) => c.kind)).toEqual(['lap', 'stint_start', 'lap']);
	});
});

describe('flag and finish', () => {
	it('relayFlagMs is the first team to complete the distance', () => {
		const lap = (end: number) => ({
			driver_id: 1,
			start_ms: 0,
			end_ms: end,
			lap_ms: 0,
			out_lap: false
		});
		expect(relayFlagMs([[lap(10), lap(20)], [lap(5), lap(25)], [lap(1)]], 2)).toBe(20);
		expect(relayFlagMs([[lap(10)]], 2)).toBeNull();
	});

	it('lapsUntilFinish caps the distance and ends at the first lap after the flag', () => {
		const laps = [10, 20, 30, 40].map((end) => ({
			driver_id: 1,
			start_ms: end - 10,
			end_ms: end,
			lap_ms: 10,
			out_lap: false
		}));
		expect(lapsUntilFinish(laps, 3, null)).toMatchObject({ finished: true });
		expect(lapsUntilFinish(laps, 3, null).laps).toHaveLength(3);
		expect(lapsUntilFinish(laps, 10, 25).laps).toHaveLength(3);
		expect(lapsUntilFinish(laps, 10, 25).finished).toBe(true);
		expect(lapsUntilFinish(laps, 10, 45)).toMatchObject({ finished: false });
	});

	it('finishes everyone at their next counted lap after the leader', () => {
		const race = buildRelayRace(
			[team(1, ['A']), team(2, ['A'])],
			[
				...passes(1, [
					['A', 30],
					['A', 60],
					['A', 90],
					['A', 120]
				]),
				...passes(2, [
					['A', 35],
					['A', 70],
					['A', 105],
					['A', 140]
				])
			],
			rules({ required_laps: 3 })
		);
		expect(race.flag_ms).toBe(START + 90 * S);
		expect(race.status).toBe('finished');
		expect(only(race, 1)).toMatchObject({
			position: 1,
			lap_count: 3,
			finished: true,
			total_ms: 90 * S,
			laps_down: 0
		});
		expect(only(race, 2)).toMatchObject({
			position: 2,
			lap_count: 3,
			finished: true,
			total_ms: 105 * S,
			gap_laps: 0,
			gap_ms: 15 * S
		});
	});

	it('a team crossing at the exact flag millisecond finishes', () => {
		const race = buildRelayRace(
			[team(1, ['A']), team(2, ['A'])],
			[
				...passes(1, [
					['A', 30],
					['A', 60]
				]),
				...passes(2, [
					['A', 60],
					['A', 90]
				])
			],
			rules({ required_laps: 2 })
		);
		expect(only(race, 2)).toMatchObject({ lap_count: 1, finished: true, laps_down: 1 });
	});

	it('a lapped team finishes a lap down at its next crossing', () => {
		const race = buildRelayRace(
			[team(1, ['A']), team(2, ['A'])],
			[
				...passes(1, [
					['A', 30],
					['A', 60],
					['A', 90]
				]),
				...passes(2, [
					['A', 50],
					['A', 100],
					['A', 150]
				])
			],
			rules({ required_laps: 3 })
		);
		expect(only(race, 2)).toMatchObject({
			lap_count: 2,
			finished: true,
			laps_down: 1,
			total_ms: 100 * S,
			gap_laps: 1,
			gap_ms: null
		});
	});

	it('a stint start after the flag is not a finish', () => {
		const race = buildRelayRace(
			[team(1, ['A']), team(2, ['A', 'B'])],
			[
				...passes(1, [
					['A', 30],
					['A', 60]
				]),
				...passes(2, [
					['A', 20],
					['B', 250], // stint start after the flag at 60 s
					['B', 290] // first counted lap after the flag → finish
				])
			],
			rules({ required_laps: 2 })
		);
		expect(only(race, 2)).toMatchObject({
			lap_count: 2,
			finished: true,
			driver_changes: 1,
			total_ms: 290 * S,
			drive_time_ms: (20 + 40) * S
		});
	});

	it('ignores laps, changes and nullified crossings after a team finished', () => {
		const race = buildRelayRace(
			[team(1, ['A', 'B'])],
			passes(1, [
				['A', 30],
				['A', 60], // finish (2 laps)
				['B', 100], // nullified, but after the finish
				['B', 300], // stint start after the finish
				['B', 330]
			]),
			rules({ required_laps: 2 })
		);
		expect(only(race)).toMatchObject({
			lap_count: 2,
			driver_changes: 0,
			nullified_count: 0,
			current_driver_id: 100
		});
		expect(driver(only(race), 'B')).toMatchObject({ stints: 0, nullified_count: 0 });
	});
});

describe('ranking and status', () => {
	it('ranks by laps, then by crossing time including pit time — not by drive time', () => {
		// Team 1 changes driver and loses time in the pits; team 2 never stops but
		// laps slower. Same laps: team 2 crossed first, so it ranks first even
		// though team 1 has the lower summed drive time.
		const race = buildRelayRace(
			[team(1, ['A', 'B']), team(2, ['A'])],
			[
				...passes(1, [
					['A', 20],
					['B', 200],
					['B', 220]
				]),
				...passes(2, [
					['A', 100],
					['A', 200]
				])
			],
			rules({ required_laps: 10 })
		);
		expect(race.standings.map((s) => s.team_id)).toEqual([2, 1]);
		expect(only(race, 1).drive_time_ms).toBe(40 * S);
		expect(only(race, 2).drive_time_ms).toBe(200 * S);
		expect(only(race, 1).gap_ms).toBe(20 * S);
	});

	it('teams with no laps sort last by name', () => {
		const race = buildRelayRace(
			[team(3, ['A'], 'Zulu'), team(2, ['A'], 'Alpha'), team(1, ['A'], 'Mike')],
			passes(1, [['A', 30]]),
			rules()
		);
		expect(race.standings.map((s) => s.team_name)).toEqual(['Mike', 'Alpha', 'Zulu']);
		expect(only(race, 2)).toMatchObject({
			lap_count: 0,
			elapsed_ms: null,
			gap_laps: 1,
			gap_ms: null,
			current_driver_id: null,
			best_lap_ms: null,
			median_lap_ms: null,
			drive_time_ms: 0
		});
	});

	it('closing the race marks unfinished teams DNF and keeps finishers', () => {
		const race = buildRelayRace(
			[team(1, ['A']), team(2, ['A'])],
			[
				...passes(1, [
					['A', 30],
					['A', 60]
				]),
				...passes(2, [
					['A', 40],
					['A', 100] // after the close
				])
			],
			rules({ required_laps: 2, closed_at: START + 70 * S })
		);
		expect(race.status).toBe('closed');
		expect(only(race, 1)).toMatchObject({ finished: true, dnf: false });
		expect(only(race, 2)).toMatchObject({ finished: false, dnf: true, lap_count: 1 });
	});

	it('a race ended before the flag ranks DNFs by laps then elapsed', () => {
		const race = buildRelayRace(
			[team(1, ['A']), team(2, ['A']), team(3, ['A'])],
			[
				...passes(1, [['A', 50]]),
				...passes(2, [
					['A', 30],
					['A', 60]
				]),
				...passes(3, [['A', 40]])
			],
			rules({ closed_at: START + 70 * S })
		);
		expect(race.standings.map((s) => [s.team_id, s.dnf])).toEqual([
			[2, true],
			[3, true],
			[1, true]
		]);
	});

	it('status follows the race lifecycle', () => {
		expect(relayStatus(null, [])).toBe('not_started');
		expect(relayStatus({ started_at: 1, closed_at: null }, [])).toBe('running');
		expect(relayStatus({ started_at: 1, closed_at: null }, [{ finished: false }])).toBe('running');
		expect(
			relayStatus({ started_at: 1, closed_at: null }, [{ finished: true }, { finished: true }])
		).toBe('finished');
		expect(relayStatus({ started_at: 1, closed_at: 2 }, [{ finished: true }])).toBe('closed');
	});

	it('lists every team with empty statistics before the start', () => {
		const race = buildRelayRace(
			[team(1, ['A', 'B'])],
			passes(1, [
				['A', 30],
				['A', 60]
			]),
			null
		);
		expect(race.status).toBe('not_started');
		expect(only(race)).toMatchObject({ lap_count: 0, finished: false, dnf: false });
		expect(only(race).drivers).toHaveLength(2);
	});
});

describe('statistics', () => {
	it('aggregates per driver and per team', () => {
		const race = buildRelayRace(
			[team(1, ['A', 'B', 'C'])],
			passes(1, [
				['A', 40], // out lap (A)
				['A', 70], // 30
				['A', 102], // 32
				['B', 150], // nullified
				['B', 290], // stint start B
				['B', 318], // 28
				['B', 347], // 29
				['B', 377], // 30
				['A', 400], // nullified
				['A', 600], // stint start A
				['A', 631] // 31
			]),
			rules()
		);
		const s = only(race);
		expect(s).toMatchObject({
			lap_count: 7,
			best_lap_ms: 28 * S,
			median_lap_ms: 30 * S,
			driver_changes: 2,
			drive_time_ms: (40 + 30 + 32 + 28 + 29 + 30 + 31) * S,
			nullified_count: 2,
			elapsed_ms: 631 * S,
			current_driver_id: 100
		});
		expect(driver(s, 'A')).toMatchObject({
			lap_count: 4,
			best_lap_ms: 30 * S,
			median_lap_ms: 31 * S,
			stints: 2,
			drive_time_ms: (40 + 30 + 32 + 31) * S,
			nullified_count: 1
		});
		expect(driver(s, 'B')).toMatchObject({
			lap_count: 3,
			best_lap_ms: 28 * S,
			median_lap_ms: 29 * S,
			stints: 1,
			drive_time_ms: (28 + 29 + 30) * S,
			nullified_count: 1
		});
		expect(driver(s, 'C')).toMatchObject({
			lap_count: 0,
			best_lap_ms: null,
			median_lap_ms: null,
			stints: 0,
			drive_time_ms: 0,
			nullified_count: 0
		});
		expect(s.drivers.map((d) => d.driver_name)).toEqual(['A', 'B', 'C']);
	});

	it('current driver switches at the stint start, before the first counted lap', () => {
		const race = buildRelayRace(
			[team(1, ['A', 'B'])],
			passes(1, [
				['A', 30],
				['B', 250]
			]),
			rules()
		);
		expect(only(race).current_driver_id).toBe(101);
		expect(driver(only(race), 'B')).toMatchObject({ stints: 1, lap_count: 0 });
	});
});

describe('pickTeamColor', () => {
	it('picks an unused colour', () => {
		const used = RELAY_TEAM_COLORS.slice(1).map((c) => c.hex.toUpperCase());
		expect(pickTeamColor(used, () => 0.99).key).toBe(RELAY_TEAM_COLORS[0].key);
	});
	it('falls back to any colour when all are used', () => {
		const used = RELAY_TEAM_COLORS.map((c) => c.hex);
		expect(RELAY_TEAM_COLORS).toContainEqual(pickTeamColor(used, () => 0.999999));
		expect(pickTeamColor(used, () => 0).key).toBe(RELAY_TEAM_COLORS[0].key);
	});
});

// ---------------------------------------------------------------------------
// Randomised race simulation against an independent ground truth.
//
// The simulator drives every team lap by lap and records what each crossing
// *is* (a lap, a stint start or a nullified warm-up) as it generates it. Noise
// is layered on top: double reads inside the cooldown, warm-up crossings while
// the outgoing driver is still racing, unknown tags, pre-start and post-close
// reads, and shuffled input order. The expected result is then computed from
// the recorded truth with plain arithmetic, never via the state machine.
// ---------------------------------------------------------------------------

function mulberry32(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

type TruthCrossing = {
	driver_id: number;
	timestamp: number;
	kind: 'lap' | 'stint_start' | 'nullified';
	lap_ms?: number;
	out_lap?: boolean;
};

type SimOptions = {
	teams: number;
	requiredLaps: number;
	minChangeMs: number;
	cooldownMs: number;
	closeAfterMs?: number;
};

function simulateRelay(
	seed: number,
	opts: SimOptions
): { teams: RelayTeamInput[]; passes: RelayPass[]; rules: RelayRules; truth: TruthCrossing[][] } {
	const rnd = mulberry32(seed);
	const between = (lo: number, hi: number) => Math.floor(lo + rnd() * (hi - lo));
	const teams: RelayTeamInput[] = [];
	const truth: TruthCrossing[][] = [];
	const out: RelayPass[] = [];
	const read = (tag: string, timestamp: number, doubleRead: boolean) => {
		out.push({ tag, timestamp });
		if (doubleRead && rnd() < 0.25) {
			out.push({ tag, timestamp: timestamp + between(1, opts.cooldownMs - 1) });
		}
	};

	for (let ti = 1; ti <= opts.teams; ti++) {
		const size = between(2, 5);
		const members = Array.from({ length: size }, (_, i) => ({
			driver_id: ti * 100 + i,
			driver_name: `T${ti} D${i}`,
			tag: `TAG-${ti}-${i}`
		}));
		teams.push({ team_id: ti, team_name: `Team ${ti}`, color: '#000000', members });
		const tagOf = (id: number) => members.find((m) => m.driver_id === id)!.tag;
		const crossings: TruthCrossing[] = [];
		const pace = between(20 * S, 30 * S);

		// Warm-up before the start never counts.
		read(members[0].tag, START - between(1 * S, 60 * S), false);

		let t = START;
		let current = members[between(0, size)].driver_id;
		let lapCount = 0;
		const target = opts.requiredLaps + 25;
		while (lapCount < target) {
			const stintLaps = between(3, 40);
			for (let i = 0; i < stintLaps && lapCount < target; i++) {
				const lapMs = pace + between(-2 * S, 6 * S);
				// A teammate warming up mid-stint (not close to the change). Never
				// on the race's first lap: whoever crosses first after the start
				// signal is the starting driver.
				if (lapCount > 0 && i < stintLaps - 2 && rnd() < 0.05) {
					const others = members.filter((m) => m.driver_id !== current);
					const who = others[between(0, others.length)].driver_id;
					const at = t + between(1 * S, lapMs - 1 * S);
					crossings.push({ driver_id: who, timestamp: at, kind: 'nullified' });
					read(tagOf(who), at, true);
				}
				t += lapMs;
				crossings.push({
					driver_id: current,
					timestamp: t,
					kind: 'lap',
					lap_ms: lapMs,
					out_lap: lapCount === 0
				});
				read(tagOf(current), t, true);
				lapCount++;
			}
			if (lapCount >= target) break;

			// Driver change: next driver's crossings form a lap sequence; those
			// inside the window are nullified, the first at/after it starts the stint.
			const others = members.filter((m) => m.driver_id !== current);
			const next = others[between(0, others.length)].driver_id;
			const lastAccepted = t;
			const stintStart =
				rnd() < 0.1
					? lastAccepted + opts.minChangeMs
					: lastAccepted + opts.minChangeMs + between(1, 45 * S);
			const spacing = between(30 * S, 60 * S);
			const warmups = between(0, 4);
			for (let w = warmups; w >= 1; w--) {
				const at = stintStart - w * spacing;
				if (at > lastAccepted + S && at < lastAccepted + opts.minChangeMs) {
					crossings.push({ driver_id: next, timestamp: at, kind: 'nullified' });
					read(tagOf(next), at, true);
				}
			}
			if (rnd() < 0.1 && opts.minChangeMs > 0) {
				// The very last millisecond of the window is still nullified.
				const at = lastAccepted + opts.minChangeMs - 1;
				const prior = crossings.filter((c) => c.driver_id === next).at(-1)?.timestamp ?? 0;
				if (at - prior >= opts.cooldownMs && stintStart - at >= opts.cooldownMs) {
					crossings.push({ driver_id: next, timestamp: at, kind: 'nullified' });
					read(tagOf(next), at, false);
				}
			}
			crossings.push({ driver_id: next, timestamp: stintStart, kind: 'stint_start' });
			read(tagOf(next), stintStart, true);
			current = next;
			t = stintStart;
		}
		crossings.sort((a, b) => a.timestamp - b.timestamp);
		truth.push(crossings);
	}

	// Unknown transponders crossing the line never count.
	for (let i = 0; i < 200; i++) out.push({ tag: `STRAY-${i % 7}`, timestamp: START + i * 997 });

	// Shuffle: the gate queue can upload out of order.
	for (let i = out.length - 1; i > 0; i--) {
		const j = Math.floor(rnd() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}

	return {
		teams,
		passes: out,
		truth,
		rules: {
			started_at: START,
			closed_at: opts.closeAfterMs === undefined ? null : START + opts.closeAfterMs,
			required_laps: opts.requiredLaps,
			cooldown_ms: opts.cooldownMs,
			min_change_ms: opts.minChangeMs
		}
	};
}

type Expected = {
	team_id: number;
	lap_count: number;
	finished: boolean;
	dnf: boolean;
	elapsed_ms: number | null;
	drive_time_ms: number;
	driver_changes: number;
	nullified_count: number;
	best_lap_ms: number | null;
	drivers: Map<
		number,
		{
			lap_count: number;
			drive_time_ms: number;
			stints: number;
			nullified: number;
			best: number | null;
		}
	>;
};

function expectedFromTruth(sim: ReturnType<typeof simulateRelay>): Expected[] {
	const { rules, teams } = sim;
	const close = rules.closed_at ?? Number.POSITIVE_INFINITY;
	const visible = sim.truth.map((cs) => cs.filter((c) => c.timestamp <= close));
	const lapsOf = (cs: TruthCrossing[]) => cs.filter((c) => c.kind === 'lap');
	const flagCandidates = visible
		.map(lapsOf)
		.filter((laps) => laps.length >= rules.required_laps)
		.map((laps) => laps[rules.required_laps - 1].timestamp);
	const flag = flagCandidates.length ? Math.min(...flagCandidates) : Number.POSITIVE_INFINITY;

	return teams.map((team, i) => {
		const counted: TruthCrossing[] = [];
		let finished = false;
		for (const lap of lapsOf(visible[i])) {
			counted.push(lap);
			if (counted.length === rules.required_laps || lap.timestamp >= flag) {
				finished = true;
				break;
			}
		}
		const finishAt = finished ? counted.at(-1)!.timestamp : Number.POSITIVE_INFINITY;
		const before = visible[i].filter((c) => c.timestamp <= finishAt);
		const drivers = new Map<
			number,
			{
				lap_count: number;
				drive_time_ms: number;
				stints: number;
				nullified: number;
				best: number | null;
			}
		>();
		for (const m of team.members)
			drivers.set(m.driver_id, {
				lap_count: 0,
				drive_time_ms: 0,
				stints: 0,
				nullified: 0,
				best: null
			});
		for (const lap of counted) {
			const d = drivers.get(lap.driver_id)!;
			d.lap_count++;
			d.drive_time_ms += lap.lap_ms!;
			if (lap.out_lap) d.stints++;
			else d.best = d.best === null ? lap.lap_ms! : Math.min(d.best, lap.lap_ms!);
		}
		for (const c of before) {
			if (c.kind === 'stint_start') drivers.get(c.driver_id)!.stints++;
			if (c.kind === 'nullified') drivers.get(c.driver_id)!.nullified++;
		}
		const timed = counted.filter((l) => !l.out_lap).map((l) => l.lap_ms!);
		return {
			team_id: team.team_id,
			lap_count: counted.length,
			finished,
			dnf: !finished && rules.closed_at !== null,
			elapsed_ms: counted.length ? counted.at(-1)!.timestamp - START : null,
			drive_time_ms: counted.reduce((sum, l) => sum + l.lap_ms!, 0),
			driver_changes: before.filter((c) => c.kind === 'stint_start').length,
			nullified_count: before.filter((c) => c.kind === 'nullified').length,
			best_lap_ms: timed.length ? Math.min(...timed) : null,
			drivers
		};
	});
}

function assertMatchesTruth(sim: ReturnType<typeof simulateRelay>) {
	const race = buildRelayRace(sim.teams, sim.passes, sim.rules);
	const expected = expectedFromTruth(sim);
	const order = [...expected].sort(
		(a, b) =>
			Number(b.finished) - Number(a.finished) ||
			b.lap_count - a.lap_count ||
			(a.elapsed_ms ?? Infinity) - (b.elapsed_ms ?? Infinity) ||
			a.team_id - b.team_id
	);
	for (const e of expected) {
		const s = race.standings.find((x) => x.team_id === e.team_id)!;
		expect({
			team_id: s.team_id,
			lap_count: s.lap_count,
			finished: s.finished,
			dnf: s.dnf,
			elapsed_ms: s.elapsed_ms,
			drive_time_ms: s.drive_time_ms,
			driver_changes: s.driver_changes,
			nullified_count: s.nullified_count,
			best_lap_ms: s.best_lap_ms
		}).toEqual({ ...e, drivers: undefined, team_id: e.team_id });
		for (const d of s.drivers) {
			const want = e.drivers.get(d.driver_id)!;
			expect({
				lap_count: d.lap_count,
				drive_time_ms: d.drive_time_ms,
				stints: d.stints,
				nullified: d.nullified_count,
				best: d.best_lap_ms
			}).toEqual(want);
		}
		// Invariants that must hold for any race.
		expect(s.drivers.reduce((n, d) => n + d.lap_count, 0)).toBe(s.lap_count);
		expect(s.drivers.reduce((n, d) => n + d.drive_time_ms, 0)).toBe(s.drive_time_ms);
		expect(s.drivers.reduce((n, d) => n + d.nullified_count, 0)).toBe(s.nullified_count);
		expect(s.drivers.reduce((n, d) => n + d.stints, 0)).toBe(
			s.lap_count > 0 ? s.driver_changes + 1 : s.driver_changes
		);
		expect(s.lap_count).toBeLessThanOrEqual(sim.rules.required_laps);
	}
	expect(race.standings.map((s) => s.team_id)).toEqual(order.map((e) => e.team_id));
	return race;
}

describe('simulated races match the ground truth', () => {
	it('a 500-lap endurance race with 10 teams', () => {
		const sim = simulateRelay(500, {
			teams: 10,
			requiredLaps: 500,
			minChangeMs: 180 * S,
			cooldownMs: 5 * S
		});
		const race = assertMatchesTruth(sim);
		expect(race.status).toBe('finished');
		expect(race.standings[0]).toMatchObject({ lap_count: 500, finished: true, laps_down: 0 });
		expect(race.standings.every((s) => s.finished)).toBe(true);
		expect(race.standings.some((s) => s.laps_down! > 0)).toBe(true);
		expect(race.standings.reduce((n, s) => n + s.nullified_count, 0)).toBeGreaterThan(50);
		expect(race.standings.reduce((n, s) => n + s.driver_changes, 0)).toBeGreaterThan(50);
	});

	it.each(Array.from({ length: 60 }, (_, i) => i + 1))('seed %i', (seed) => {
		const rnd = mulberry32(seed * 7919);
		assertMatchesTruth(
			simulateRelay(seed, {
				teams: 1 + Math.floor(rnd() * 8),
				requiredLaps: 20 + Math.floor(rnd() * 120),
				minChangeMs: Math.floor(60 * S + rnd() * 240 * S),
				cooldownMs: Math.floor(1 * S + rnd() * 9 * S)
			})
		);
	});

	it.each(Array.from({ length: 20 }, (_, i) => i + 1))('ended early, seed %i', (seed) => {
		const rnd = mulberry32(seed * 104729);
		const race = assertMatchesTruth(
			simulateRelay(1000 + seed, {
				teams: 2 + Math.floor(rnd() * 6),
				requiredLaps: 100,
				minChangeMs: 120 * S,
				cooldownMs: 5 * S,
				closeAfterMs: Math.floor(10 * 60 * S + rnd() * 50 * 60 * S)
			})
		);
		expect(race.status).toBe('closed');
	});

	it('is fast enough to recompute on every pass (20 teams × 1000 laps)', () => {
		const sim = simulateRelay(42, {
			teams: 20,
			requiredLaps: 1000,
			minChangeMs: 180 * S,
			cooldownMs: 5 * S
		});
		expect(sim.passes.length).toBeGreaterThan(20_000);
		const t0 = performance.now();
		buildRelayRace(sim.teams, sim.passes, sim.rules);
		expect(performance.now() - t0).toBeLessThan(1000);
	});
});

describe('race administration rules', () => {
	const fresh = { gate_id: 'g', started_at: null, closed_at: null };
	const running = { gate_id: 'g', started_at: 1, closed_at: null };
	const ended = { gate_id: 'g', started_at: 1, closed_at: 2 };

	it('locks the rules at the start but never the gate', () => {
		expect(relayConfigChangeError(fresh, { min_change_ms: 1, required_laps: 2 })).toBeNull();
		for (const patch of [{ cooldown_ms: 1 }, { required_laps: 1 }, { min_change_ms: 1 }])
			expect(relayConfigChangeError(running, patch)).not.toBeNull();
		expect(relayConfigChangeError(running, {})).toBeNull();
		expect(relayConfigChangeError(ended, {})).toBeNull();
	});

	it('requires a gate and non-empty teams to start, once', () => {
		expect(relayStartError(fresh, [2, 1])).toBeNull();
		expect(relayStartError({ ...fresh, gate_id: null }, [2])).toMatch(/gate/);
		expect(relayStartError(fresh, [])).toMatch(/team/);
		expect(relayStartError(fresh, [2, 0])).toMatch(/driver/);
		expect(relayStartError(running, [2])).toMatch(/already/);
		expect(relayStartBlocker(fresh, [1])).toBeNull();
		expect(relayStartBlocker({ ...fresh, gate_id: null }, [])).toBe('no_gate');
		expect(relayStartBlocker(fresh, [])).toBe('no_teams');
		expect(relayStartBlocker(fresh, [0])).toBe('empty_team');
		expect(relayStartBlocker(running, [])).toBe('started');
	});

	it('ends, resumes and resets only from the right state', () => {
		expect(relayEndError(fresh)).not.toBeNull();
		expect(relayEndError(running)).toBeNull();
		expect(relayEndError(ended)).not.toBeNull();
		expect(relayResumeError(running)).not.toBeNull();
		expect(relayResumeError(ended)).toBeNull();
		expect(relayResetError(fresh)).not.toBeNull();
		expect(relayResetError(running)).toBeNull();
		expect(relayResetError(ended)).toBeNull();
	});

	it('deletes a team with drivers only before the start', () => {
		expect(relayTeamDeleteError(fresh, 3)).toBeNull();
		expect(relayTeamDeleteError(running, 0)).toBeNull();
		expect(relayTeamDeleteError(running, 1)).not.toBeNull();
	});

	it('closes at the later of now and the latest pass', () => {
		expect(relayCloseAt(100, null)).toBe(100);
		expect(relayCloseAt(100, 90)).toBe(100);
		expect(relayCloseAt(100, 120)).toBe(120);
	});

	it('lists active participants that are in no team', () => {
		const drivers = [
			{ id: 1, active: true },
			{ id: 2, active: true },
			{ id: 3, active: false }
		];
		expect(unassignedDrivers(drivers, [{ members: [{ driver_id: 1 }] }])).toEqual([
			{ id: 2, active: true }
		]);
	});
});
