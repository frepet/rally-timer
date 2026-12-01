/**
 * Relay race integration checks against real PostgreSQL + HTTP. Called from
 * verify-events.mjs once the dev server is up.
 *
 * Simulates a ~2 h, three-team relay through the public gate endpoints:
 * out-of-order batched uploads with duplicates and double reads, tyre-warming
 * crossings inside the change window, a mid-race gate swap with a late upload
 * from the dead gate, a roster fix mid-race, end/resume and the rule locks.
 * Expected results are derived from the simulator's own record of what each
 * crossing is, never from the app's domain code.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const S = 1000;
const MIN_CHANGE = 120 * S;
const COOLDOWN = 5 * S;
const REQUIRED = 250;

/** Deterministic race: per team, a list of { tag, ts, kind, driver, lap_ms?, out_lap? }. */
function simulate(start, teams) {
	return teams.map((team, ti) => {
		const crossings = [];
		const reads = [];
		const read = (tag, ts, double) => {
			reads.push({ tag, ts });
			if (double) reads.push({ tag, ts: ts + 2 * S });
		};
		let t = start;
		let n = 0;
		let driverIndex = 0;
		let lap = 0;
		while (lap < REQUIRED + 8) {
			const driver = team.members[driverIndex];
			for (let i = 0; i < 40 && lap < REQUIRED + 8; i++) {
				const lapMs = 25 * S + ti * 700 + ((lap * 37) % 1500);
				if (i === 10 && team.members.length > 1) {
					// A teammate crosses mid-stint (warming up): nullified.
					const other = team.members[(driverIndex + 1) % team.members.length];
					crossings.push({ driver: other, ts: t + 9 * S, kind: 'nullified' });
					read(other.tag, t + 9 * S, false);
				}
				t += lapMs;
				crossings.push({ driver, ts: t, kind: 'lap', lap_ms: lapMs, out_lap: lap === 0 });
				read(driver.tag, t, ++n % 7 === 0);
				lap++;
			}
			if (lap >= REQUIRED + 8) break;
			driverIndex = (driverIndex + 1) % team.members.length;
			const next = team.members[driverIndex];
			const last = t;
			crossings.push({ driver: next, ts: last + 60 * S, kind: 'nullified' });
			read(next.tag, last + 60 * S, true);
			t = last + MIN_CHANGE + 15 * S;
			crossings.push({ driver: next, ts: t, kind: 'stint_start' });
			read(next.tag, t, false);
		}
		return { crossings, reads };
	});
}

function expected(start, teams, sims, closedAt = null) {
	const visible = sims.map((s) => s.crossings.filter((c) => closedAt === null || c.ts <= closedAt));
	const laps = visible.map((cs) => cs.filter((c) => c.kind === 'lap'));
	const flags = laps.filter((l) => l.length >= REQUIRED).map((l) => l[REQUIRED - 1].ts);
	const flag = flags.length ? Math.min(...flags) : Infinity;
	return teams.map((team, i) => {
		const counted = [];
		let finished = false;
		for (const l of laps[i]) {
			counted.push(l);
			if (counted.length === REQUIRED || l.ts >= flag) {
				finished = true;
				break;
			}
		}
		const until = finished ? counted.at(-1).ts : Infinity;
		const before = visible[i].filter((c) => c.ts <= until);
		return {
			name: team.name,
			lap_count: counted.length,
			finished,
			elapsed_ms: counted.length ? counted.at(-1).ts - start : null,
			drive_time_ms: counted.reduce((a, l) => a + l.lap_ms, 0),
			driver_changes: before.filter((c) => c.kind === 'stint_start').length,
			nullified_count: before.filter((c) => c.kind === 'nullified').length,
			drivers: Object.fromEntries(
				team.members.map((m) => [m.name, counted.filter((l) => l.driver === m).length])
			)
		};
	});
}

function summary(race) {
	return race.standings.map((s) => ({
		name: s.team_name,
		lap_count: s.lap_count,
		finished: s.finished,
		elapsed_ms: s.elapsed_ms,
		drive_time_ms: s.drive_time_ms,
		driver_changes: s.driver_changes,
		nullified_count: s.nullified_count,
		drivers: Object.fromEntries(s.drivers.map((d) => [d.driver_name, d.lap_count]))
	}));
}

function ranked(list) {
	return [...list].sort(
		(a, b) =>
			Number(b.finished) - Number(a.finished) ||
			b.lap_count - a.lap_count ||
			(a.elapsed_ms ?? Infinity) - (b.elapsed_ms ?? Infinity)
	);
}

export async function verifyRelay({ request, get, db }) {
	const [cls] = await db`SELECT id FROM classes ORDER BY id LIMIT 1`;
	const run = randomUUID().slice(0, 6);
	const names = ['Red', 'Blue', 'Green'];
	const teams = [];
	const allDrivers = [];
	for (let ti = 0; ti < 3; ti++) {
		const members = [];
		for (let di = 0; di < 3; di++) {
			const name = `Relay ${names[ti]} ${di + 1}`;
			const tag = `RELAY-${run}-${ti}-${di}`;
			const [row] =
				await db`INSERT INTO drivers(name,class_id,tag) VALUES (${name},${cls.id},${tag}) RETURNING id`;
			members.push({ id: row.id, name, tag });
			allDrivers.push(row.id);
		}
		teams.push({ name: names[ti], members });
	}
	const [bystander] =
		await db`INSERT INTO drivers(name,class_id,tag) VALUES ('Relay bystander',${cls.id},${`RELAY-${run}-X`}) RETURNING id`;
	const gateA = randomUUID();
	const gateB = randomUUID();
	await db`INSERT INTO gates(id,name,last_seen,created_at) VALUES (${gateA},'Relay A',${Date.now()},${Date.now()}),(${gateB},'Relay B',${Date.now()},${Date.now()})`;

	const ev = await request('POST', '/api/events', { type: 'relay', name: 'Relay 500' }, 201);
	const q = `?event_id=${ev.id}`;
	await request('PUT', `/api/events/${ev.id}/participants`, { driver_ids: allDrivers });

	// --- Setup and start guards -------------------------------------------------
	const cfg = await get(`/api/relay${q}`);
	assert.equal(cfg.min_change_ms, 180000, 'default change window is 3 minutes');
	assert.equal(cfg.race.status, 'not_started');
	await request('PATCH', `/api/relay${q}`, {
		cooldown_ms: COOLDOWN,
		required_laps: REQUIRED,
		min_change_ms: MIN_CHANGE
	});
	await request('POST', `/api/relay/start${q}`, undefined, 409); // no gate, no teams
	await request('PATCH', `/api/relay${q}`, { gate_id: gateA });
	await request('POST', `/api/relay/start${q}`, undefined, 409); // no teams
	await request('POST', `/api/relay/teams${q}`, { name: 'x', color: 'red' }, 400);
	for (const team of teams) {
		team.id = (
			await request('POST', `/api/relay/teams${q}`, { name: team.name, color: '#123456' }, 201)
		).id;
	}
	await request('POST', `/api/relay/start${q}`, undefined, 409); // empty teams
	for (const team of teams) {
		// Green's third driver is "forgotten" and only added mid-race.
		const placed = team.name === 'Green' ? team.members.slice(0, 2) : team.members;
		for (const m of placed)
			await request('PUT', `/api/relay/members${q}`, { driver_id: m.id, team_id: team.id });
	}
	await request(
		'PUT',
		`/api/relay/members${q}`,
		{ driver_id: bystander.id, team_id: teams[0].id },
		400
	); // not an event participant
	const extra = (
		await request('POST', `/api/relay/teams${q}`, { name: 'Spare', color: '#abcdef' }, 201)
	).id;
	await request('DELETE', `/api/relay/teams/${extra}${q}`, undefined, 204);
	await request('POST', `/api/relay/start${q}`);
	await request('POST', `/api/relay/start${q}`, undefined, 409);
	await request('PATCH', `/api/relay${q}`, { min_change_ms: 1000 }, 409);
	await request('PATCH', `/api/relay${q}`, { required_laps: 10 }, 409);
	await request('PATCH', `/api/relay${q}`, { cooldown_ms: 0 }, 409);
	await request('DELETE', `/api/relay/teams/${teams[0].id}${q}`, undefined, 409);

	// Pretend the race started 3 h ago so every simulated pass lies in the past.
	const start = Date.now() - 3 * 60 * 60 * S;
	await db`UPDATE relay SET started_at=${start} WHERE event_id=${ev.id}`;
	await db`UPDATE gate_assignments SET assigned_at=${start - 60 * S} WHERE event_id=${ev.id} AND released_at IS NULL`;

	const sims = simulate(start, teams);
	const reads = sims.flatMap((s) => s.reads);
	const swapAt = start + 60 * 60 * S;
	const phase1 = reads.filter((r) => r.ts < swapAt);
	const phase2 = reads.filter((r) => r.ts >= swapAt);
	const shuffle = (list) => {
		const out = [...list];
		let seed = 12345;
		for (let i = out.length - 1; i > 0; i--) {
			seed = (seed * 1103515245 + 12345) % 2 ** 31;
			const j = seed % (i + 1);
			[out[i], out[j]] = [out[j], out[i]];
		}
		return out;
	};
	const upload = async (gate, list) => {
		for (let i = 0; i < list.length; i += 50) {
			const events = list
				.slice(i, i + 50)
				.map((r) => ({ gate_id: gate, tag: r.tag, timestamp_ms: r.ts }));
			await request('POST', '/api/gate-sync', { events });
		}
	};

	// --- Phase 1 on gate A; the last 10 % stays queued in the gate ----------------
	const p1 = shuffle(phase1);
	const queued = p1.slice(Math.floor(p1.length * 0.9));
	await upload(gateA, p1.slice(0, Math.floor(p1.length * 0.9)));
	await upload(gateA, p1.slice(0, 200)); // re-sent batch: deduplicated
	await request(
		'POST',
		'/api/gate-event',
		{
			gate_id: gateA,
			tag: 'STRAY-TRANSPONDER',
			timestamp_ms: start + 30 * S
		},
		201
	);

	// Toggling another participant must not disturb the teams.
	await request('PUT', `/api/events/${ev.id}/participants`, {
		driver_ids: [...allDrivers, bystander.id]
	});
	await request('PUT', `/api/events/${ev.id}/participants`, { driver_ids: allDrivers });
	assert.deepEqual(
		(await get(`/api/relay${q}`)).teams.map((t) => t.members.length),
		[3, 3, 2],
		'participant toggles keep team membership'
	);

	// --- Gate A dies: swap to gate B mid-race ----------------------------------
	await request('PATCH', `/api/relay${q}`, { gate_id: gateB });
	await db`UPDATE gate_assignments SET released_at=${swapAt} WHERE gate_id=${gateA} AND event_id=${ev.id}`;
	await db`UPDATE gate_assignments SET assigned_at=${swapAt} WHERE gate_id=${gateB} AND event_id=${ev.id} AND released_at IS NULL`;
	await upload(gateB, shuffle(phase2));
	await upload(gateA, queued); // dead gate's queue arrives late
	const greenLaps = (race) => race.standings.find((s) => s.team_name === 'Green').lap_count;
	const beforeFix = greenLaps((await get(`/api/relay${q}`)).race);

	// --- Roster fix: Green's third driver was forgotten --------------------------
	const green = teams[2];
	await request('PUT', `/api/relay/members${q}`, {
		driver_id: green.members[2].id,
		team_id: green.id
	});

	const t0 = performance.now();
	const final = await get(`/api/relay${q}`);
	const elapsedMs = performance.now() - t0;
	assert(elapsedMs < 2000, `GET /api/relay took ${elapsedMs} ms`);
	assert(greenLaps(final.race) > beforeFix, 'roster fix credits the driver retroactively');
	const want = ranked(expected(start, teams, sims));
	assert.deepEqual(summary(final.race), want, 'full race matches the simulated truth');
	assert.equal(final.race.status, 'finished');
	assert.equal(final.race.standings[0].lap_count, REQUIRED);
	assert(final.race.standings.every((s) => s.nullified_count > 0 && s.driver_changes > 0));
	assert.equal(final.gate_id, gateB);

	// --- End, resume and lock ----------------------------------------------------
	await request('DELETE', `/api/relay/end${q}`, undefined, 409); // not ended
	await request('POST', `/api/relay/end${q}`);
	const ended = await get(`/api/relay${q}`);
	assert.equal(ended.race.status, 'closed');
	assert.deepEqual(summary(ended.race), want, 'ending a finished race changes nothing');
	await request('POST', `/api/relay/end${q}`, undefined, 409);
	await request('DELETE', `/api/relay/end${q}`);
	assert.equal((await get(`/api/relay${q}`)).race.status, 'finished');

	// Ending early: unfinished teams DNF; resuming restores everything.
	await db`UPDATE relay SET closed_at=${swapAt} WHERE event_id=${ev.id}`;
	const early = await get(`/api/relay${q}`);
	assert.deepEqual(summary(early.race), ranked(expected(start, teams, sims, swapAt)));
	assert(early.race.standings.every((s) => s.dnf && !s.finished));
	await request('DELETE', `/api/relay/end${q}`);
	assert.deepEqual(summary((await get(`/api/relay${q}`)).race), want, 'resume is lossless');

	await request('PATCH', `/api/events/${ev.id}`, { is_locked: true }, 400); // gate attached
	await request('PATCH', `/api/relay${q}`, { gate_id: null });
	await request('PATCH', `/api/events/${ev.id}`, { is_locked: true });
	await request(
		'PUT',
		`/api/relay/members${q}`,
		{ driver_id: green.members[2].id, team_id: null },
		409
	);
	await request('POST', `/api/relay/end${q}`, undefined, 409);
	assert.deepEqual(summary((await get(`/api/relay${q}`)).race), want, 'locked results persist');
	await request(
		'POST',
		`/api/submit-rally?event_id=${ev.id}`,
		{ name: 'x', championship_ids: [] },
		400
	);
	console.log(
		`PASS relay race: ${reads.length} reads, gate swap, late upload, roster fix, end/resume, locks (GET ${Math.round(elapsedMs)} ms)`
	);
}
