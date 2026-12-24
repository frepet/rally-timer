import { describe, expect, it } from 'vitest';

import { buildRelayRace } from './buildRace';
import type { RelayPass, RelayRules, RelayTeamInput } from './race';
import { S, START } from './testFixtures';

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
