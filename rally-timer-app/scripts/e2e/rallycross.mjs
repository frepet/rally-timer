/**
 * Rallycross integration checks against real PostgreSQL + HTTP. Called from
 * run.mjs once the server is up.
 *
 * Runs a small rallycross event through the public endpoints on a compressed
 * real-time clock (laps of ~0.5 s), so the same drivers can race again in a
 * later heat and earlier passes must not leak into it:
 *   heat 1 — uploaded like the real gate: /api/gate-sync batches, shuffled,
 *            each resent once, with double reads, slow-down laps, a lapped
 *            driver and foreign tags; auto-closes at the completing crossing;
 *   heat 2 — single /api/gate-event passes, a breakdown, so no auto-close;
 *            the admin close marks the DNF;
 *   heat 3 — judged finish order (close-manual) without timing;
 * then points, suggested groups, the lifecycle guards, submit/lock and reset.
 * Expected results come from the simulator's own record of each crossing,
 * never from the app's domain code.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

import { assertRatingsSaved } from './ratings.mjs';
import { sleep } from './support.mjs';

const LAPS = 4;
const COOLDOWN = 200;
const DOUBLE_READ = 60; // a second read of the same crossing, inside the cooldown

/**
 * Crossings for one timed heat. Each driver: lap_ms, how many laps they cross
 * before stopping (a breakdown) and an optional slow-down lap after finishing.
 * Returns every read and, per driver, the crossing that ends their heat.
 */
function simulateHeat(start, drivers) {
	const crossings = drivers.map((d) => {
		const count = d.crossings ?? LAPS + 1; // + slow-down lap
		return Array.from({ length: count }, (_, i) => ({
			tag: d.tag,
			ts: start + d.lap_ms * (i + 1)
		}));
	});
	// Chequered flag: the first driver to complete LAPS laps. Everyone else ends
	// at their next crossing at or after it (or LAPS laps, whichever is first).
	const flag = Math.min(...crossings.filter((c) => c.length >= LAPS).map((c) => c[LAPS - 1].ts));
	const finish = new Map();
	drivers.forEach((d, i) => {
		const idx = crossings[i].findIndex((c, n) => n === LAPS - 1 || c.ts >= flag);
		if (idx !== -1) finish.set(d.tag, { ts: crossings[i][idx].ts, laps: idx + 1 });
	});
	const reads = crossings.flat().flatMap((c, i) =>
		// Every third crossing is read twice, as a real antenna often does.
		i % 3 === 0 ? [c, { tag: c.tag, ts: c.ts + DOUBLE_READ }] : [c]
	);
	return { reads, finish, end: Math.max(...reads.map((r) => r.ts)) };
}

export async function verifyRallycross({ request, get, db }) {
	const classes = await db`SELECT id FROM classes ORDER BY id LIMIT 2`;
	const run = randomUUID().slice(0, 6);
	const d = {};
	for (const [i, key] of ['A', 'B', 'C', 'D', 'E', 'F', 'X'].entries()) {
		const name = `RX ${key} ${run}`;
		const tag = `RX-${run}-${key}`;
		const [row] =
			await db`INSERT INTO drivers(name,class_id,tag) VALUES (${name},${classes[i % 2].id},${tag}) RETURNING id`;
		d[key] = { id: row.id, name, tag };
	}
	const field = ['A', 'B', 'C', 'D', 'E', 'F'].map((k) => d[k]); // X is not entered
	const gate = randomUUID();
	await db`INSERT INTO gates(id,name,last_seen,created_at) VALUES (${gate},'RX gate',${Date.now()},${Date.now()})`;

	const ev = await request('POST', '/api/events', { type: 'rallycross', name: 'RX verify' }, 201);
	const q = `?event_id=${ev.id}`;
	const config = () => get(`/api/rallycross${q}`);
	const heatDetail = async (id) => (await config()).heats.find((heat) => heat.id === id);
	/** What is stored about each driver of a heat, by name. */
	const heatEntries = async (id) => {
		const entries = await db`
			SELECT d.name, e.dnf, e.manual_position
			FROM rallycross_heat_entries e JOIN drivers d ON d.id = e.driver_id
			WHERE e.heat_id = ${id}
		`;
		return Object.fromEntries(entries.map((entry) => [entry.name, entry]));
	};
	const createHeat = (keys, expected = 201) =>
		request('POST', `/api/rallycross/heat${q}`, { driver_ids: keys.map((k) => d[k].id) }, expected);
	const startHeat = async (id) =>
		(await request('POST', `/api/rallycross/heat/${id}/start${q}`)).started_at;
	const sync = (reads) =>
		request('POST', '/api/gate-sync', {
			events: reads.map((r) => ({ gate_id: gate, tag: r.tag, timestamp_ms: r.ts }))
		});
	const heatResults = async (number) =>
		Object.fromEntries(
			(await get(`/api/rallycross/leaderboard${q}`)).flatMap((row) =>
				row.heat_results.filter((r) => r.heat_number === number).map((r) => [r.driver_name, r])
			)
		);
	await request('PUT', `/api/events/${ev.id}/participants`, {
		driver_ids: field.map((x) => x.id)
	});

	// --- Config and setup guards ----------------------------------------------
	let cfg = await config();
	assert.equal(cfg.max_per_heat, 4, 'default max_per_heat');
	assert.equal(cfg.required_laps, 3, 'default required_laps');
	assert.deepEqual(cfg.heats, []);
	assert.equal(cfg.active_heat, null);
	await request('PATCH', `/api/rallycross${q}`, {
		max_per_heat: 3,
		required_laps: LAPS,
		cooldown_ms: COOLDOWN
	});
	cfg = await config();
	assert.deepEqual(
		[cfg.max_per_heat, cfg.required_laps, cfg.cooldown_ms],
		[3, LAPS, COOLDOWN],
		'config PATCH persists'
	);
	await request('POST', `/api/rallycross/heat${q}`, { driver_ids: [d.A.id, d.X.id] }, 400); // X is not a participant
	const h1 = await createHeat(['A', 'B', 'C']);
	assert.equal(h1.number, 1);
	assert.equal(h1.required_laps, LAPS, 'heat takes required_laps from config');
	assert.equal((await config()).active_heat, null, 'created heat is not active until started');
	await request('POST', `/api/rallycross/heat/${h1.id}/start${q}`, undefined, 409); // no gate
	await request('PATCH', `/api/rallycross${q}`, { gate_id: gate });
	assert.equal((await config()).gate_id, gate);
	console.log('PASS rallycross config, participant and gate guards');

	// --- Heat 1: batched gate-sync uploads auto-close the heat -----------------
	const start1 = await startHeat(h1.id);
	assert.equal((await config()).active_heat.id, h1.id);
	await createHeat(['D'], 409); // one running heat at a time
	await request('PATCH', `/api/rallycross${q}`, { gate_id: null }, 409); // gate locked while running
	await request('PATCH', `/api/gate/${gate}`, { stage_id: null }, 409); // also from the gates page
	// A wins; B finishes the full distance last; C is lapped and ends at the flag.
	const heat1 = simulateHeat(start1, [
		{ tag: d.A.tag, lap_ms: 400 },
		{ tag: d.B.tag, lap_ms: 450 },
		{ tag: d.C.tag, lap_ms: 560 }
	]);
	assert.equal(heat1.finish.get(d.C.tag).laps, LAPS - 1, 'simulation laps C');
	const closesAt1 = Math.max(...[...heat1.finish.values()].map((f) => f.ts));
	const reads1 = [
		...heat1.reads,
		{ tag: d.D.tag, ts: start1 + 900 }, // a car from another heat drives through
		{ tag: `RX-${run}-UNKNOWN`, ts: start1 + 1000 } // a tag nobody owns
	].sort((a, b) => a.ts - b.ts);
	const batches = [];
	for (let i = 0; i < reads1.length; i += 4) batches.push(reads1.slice(i, i + 4).reverse());
	let uploaded = [];
	for (const [i, batch] of batches.entries()) {
		// The gate resends a batch when the response is lost: include the previous one.
		const resent = i > 0 ? batches[i - 1] : [];
		const res = await sync([...batch, ...resent]);
		assert.equal(res.stored, batch.length, 'resent passes are duplicates, not new passes');
		assert.equal(res.failed, 0);
		uploaded = uploaded.concat(batch);
		const done = uploaded.some((r) => r.ts === closesAt1);
		const heat = await heatDetail(h1.id);
		assert.equal(
			heat.closed_at,
			done ? closesAt1 : null,
			`after batch ${i + 1}: heat closes exactly at the completing crossing`
		);
	}
	assert.equal((await config()).active_heat, null);
	const results1 = await heatResults(1);
	for (const key of ['A', 'B', 'C']) {
		const r = results1[d[key].name];
		const f = heat1.finish.get(d[key].tag);
		assert.equal(r.finished, true, `${key} finished heat 1`);
		assert.equal(r.dnf, false);
		assert.equal(r.lap_count, f.laps, `${key} heat 1 laps (double reads ignored)`);
		assert.equal(r.total_ms, f.ts - start1, `${key} heat 1 time`);
		assert.equal(r.laps_down, LAPS - f.laps);
	}
	// A real lap after the close (beyond the cooldown) changes nothing.
	await sync([{ tag: d.B.tag, ts: closesAt1 + 2 * COOLDOWN }]);
	assert.deepEqual(await heatResults(1), results1, 'late upload leaves the closed heat alone');
	assert.equal((await heatDetail(h1.id)).closed_at, closesAt1);
	console.log('PASS heat 1: batched/resent/shuffled uploads auto-close at the completing pass');

	// Let real time pass the simulated race so heat 2 starts after every heat 1 pass.
	await sleep(Math.max(0, heat1.end + 50 - Date.now()));

	// --- Heat 2: single gate-event passes, a breakdown and the admin close -----
	const h2 = await createHeat(['A', 'D', 'E']);
	assert.equal(h2.number, 2);
	const start2 = await startHeat(h2.id);
	// D wins, A (who raced heat 1) finishes, E breaks down after two laps.
	const heat2 = simulateHeat(start2, [
		{ tag: d.A.tag, lap_ms: 420 },
		{ tag: d.D.tag, lap_ms: 380 },
		{ tag: d.E.tag, lap_ms: 500, crossings: 2 }
	]);
	for (const r of [...heat2.reads].sort((a, b) => a.ts - b.ts)) {
		await request(
			'POST',
			'/api/gate-event',
			{ gate_id: gate, tag: r.tag, timestamp_ms: r.ts },
			201
		);
	}
	assert.equal((await config()).active_heat?.id, h2.id, 'a stranded car keeps the heat open');
	await request(
		'POST',
		`/api/rallycross/heat/${h2.id}/close-manual${q}`,
		{ finish_order: [d.A.id] },
		409
	); // timed heat
	const closed2 = await request('POST', `/api/rallycross/heat/${h2.id}/close${q}`);
	assert(closed2.closed_at >= heat2.end, 'admin close covers every pass');
	await request('POST', `/api/rallycross/heat/${h2.id}/close${q}`, undefined, 409);
	const entries2 = await heatEntries(h2.id);
	assert.deepEqual(
		['A', 'D', 'E'].map((k) => entries2[d[k].name].dnf),
		[false, false, true],
		'only the stranded car is DNF'
	);
	const results2 = await heatResults(2);
	for (const key of ['A', 'D']) {
		const f = heat2.finish.get(d[key].tag);
		assert.equal(results2[d[key].name].lap_count, f.laps, `${key} heat 2 laps (no heat 1 leak)`);
		assert.equal(results2[d[key].name].total_ms, f.ts - start2, `${key} heat 2 time`);
	}
	assert.equal(results2[d.E.name].lap_count, 2);
	assert.equal(results2[d.E.name].finished, false);
	console.log('PASS heat 2: single passes, no leak from heat 1, no auto-close, admin close DNF');

	// --- Heat 3: judged finish order without timing ----------------------------
	const h3 = await createHeat(['B', 'C', 'F']);
	await request(
		'POST',
		`/api/rallycross/heat/${h3.id}/close-manual${q}`,
		{ finish_order: [d.X.id] },
		400
	); // not in this heat
	await request('POST', `/api/rallycross/heat/${h3.id}/close-manual${q}`, {
		finish_order: [d.F.id, d.B.id]
	});
	const entries3 = await heatEntries(h3.id);
	assert.equal((await heatDetail(h3.id)).started_at, null);
	assert.deepEqual(
		['F', 'B', 'C'].map((k) => [entries3[d[k].name].manual_position, entries3[d[k].name].dnf]),
		[
			[1, false],
			[2, false],
			[null, true]
		],
		'judged order persisted, the rest DNF'
	);
	console.log('PASS heat 3: judged finish order and DNF for the unplaced driver');

	// --- Standings: n - position + 1 points per heat, none for a DNF -------------
	const expectedPoints = { A: 3 + 2, B: 2 + 2, C: 1 + 0, D: 3, E: 0, F: 3 };
	const board = await get(`/api/rallycross/leaderboard${q}`);
	assert.deepEqual(
		Object.fromEntries(
			field.map((x) => [x.name, board.find((r) => r.driver_id === x.id)?.total_points])
		),
		Object.fromEntries(field.map((x, i) => [x.name, Object.values(expectedPoints)[i]])),
		'points per driver across the three heats'
	);
	const suggest = await get(`/api/rallycross/suggest-heat${q}`);
	assert.deepEqual(
		Object.fromEntries(suggest.candidates.map((c) => [c.driver_name, c.heat_count])),
		Object.fromEntries(
			Object.entries({ A: 2, B: 2, C: 2, D: 1, E: 1, F: 1 }).map(([key, n]) => [d[key].name, n])
		),
		'a judged heat counts as raced'
	);
	assert.deepEqual(
		suggest.groups.flat().sort((a, b) => a - b),
		field.map((x) => x.id).sort((a, b) => a - b),
		'suggested heats place every participant exactly once'
	);
	assert(
		suggest.groups.every((g) => g.length <= 3),
		'suggested heats respect max_per_heat'
	);
	console.log('PASS points, standings and suggested heats');

	// --- Submit locks the event ------------------------------------------------
	const [champ] =
		await db`INSERT INTO championships(name,created_at) VALUES ('RX verify cup',${Date.now()}) RETURNING id`;
	const submit = { name: 'RX verify', championship_ids: [champ.id] };
	await request('POST', `/api/rallycross/submit${q}`, submit, 409); // gate still assigned
	await request('PATCH', `/api/rallycross${q}`, { gate_id: null });
	const { id: submissionId } = await request('POST', `/api/rallycross/submit${q}`, submit, 201);
	assert.equal((await get(`/api/events/${ev.id}`)).event.is_locked, true);
	await createHeat(['A'], 409);
	await request('DELETE', `/api/rallycross${q}`, undefined, 409);
	await sync([{ tag: d.A.tag, ts: Date.now() }]);
	assert.deepEqual(
		await get(`/api/rallycross/leaderboard${q}`),
		board,
		'locked results are immutable'
	);

	const submission = await get(`/api/submitted-rally/${submissionId}`);
	assert.equal(submission.results.length, 3 + 3 + 3, 'one result per driver and heat');
	const lapsOfA = submission.results.find((r) => r.driver_name === d.A.name).lap_times_ms;
	assert.equal(lapsOfA.length, LAPS);
	await assertRatingsSaved(db, submission, d.A.name, d.E.name);
	// Per class, in the order of the event: A 5, C 1, E 0 and B 4, D 3 (has a time), F 3.
	const standings = await get(`/api/championship/${champ.id}/standings`);
	const championshipPoints = { A: 3, B: 3, C: 2, D: 2, E: 1, F: 1 };
	assert.deepEqual(
		Object.fromEntries(standings.map((row) => [row.driver_name, row.total_points])),
		Object.fromEntries(Object.entries(championshipPoints).map(([key, n]) => [d[key].name, n]))
	);
	console.log('PASS submit, lock guards, immutable results, ratings and championship standings');

	// --- Reset -----------------------------------------------------------------
	const ev2 = await request('POST', '/api/events', { type: 'rallycross', name: 'RX reset' }, 201);
	const q2 = `?event_id=${ev2.id}`;
	await request('PUT', `/api/events/${ev2.id}/participants`, { driver_ids: [d.A.id] });
	await request('PATCH', `/api/rallycross${q2}`, { gate_id: gate, required_laps: 9 });
	const h = await request('POST', `/api/rallycross/heat${q2}`, { driver_ids: [d.A.id] }, 201);
	await request('POST', `/api/rallycross/heat/${h.id}/start${q2}`);
	await request('DELETE', `/api/rallycross${q2}`);
	const reset = await get(`/api/rallycross${q2}`);
	assert.deepEqual(
		[reset.heats, reset.active_heat, reset.gate_id, reset.required_laps, reset.cooldown_ms],
		[[], null, null, 3, 10000],
		'reset clears heats, releases the gate and restores defaults'
	);
	assert.equal((await get('/api/gate')).find((g) => g.id === gate).assigned_event_id, null);
	console.log('PASS rallycross reset');
}
