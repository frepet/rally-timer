/**
 * Events side by side: every event keeps its own participants, stages and
 * results while they share drivers and gates, and submitting one locks only
 * that one. Continues with the rows verifyMigrations left behind.
 */
import assert from 'node:assert/strict';

import { sleep } from './support.mjs';

const LEGACY_TAG = 'LEGACY-A';
const UNKNOWN_ID = 999_999;

export async function verifyEvents(context) {
	const rallies = await verifySeparateRallies(context);
	await verifyGateReuse(context, rallies);
	await verifySubmitAndLock(context, rallies);
	await verifySimultaneousRallycross(context);
}

async function verifySeparateRallies({
	request,
	get,
	createEvent,
	setParticipants,
	createStage,
	closeStage,
	assignGate,
	pass,
	configure,
	legacy
}) {
	const { driverA, driverB, gate1 } = legacy;
	// Release migrated claims through public APIs before testing reuse.
	await assignGate(gate1, null);
	await configure('rallycross', legacy.events.find((e) => e.type === 'rallycross').id, {
		gate_id: null
	});
	const a = await createEvent('rally', 'Rally A'),
		b = await createEvent('rally', 'Rally B');
	await setParticipants(a.id, [driverA.id]);
	// One at a time, as two admins with different lists on their screens would.
	for (const driver of [driverA, driverB])
		await request('PUT', `/api/events/${b.id}/participants/${driver.id}`);
	await request('PUT', `/api/events/${b.id}/participants/${UNKNOWN_ID}`, undefined, 400);
	await request('PUT', `/api/events/${a.id}/participants/${driverB.id}`);
	await request('DELETE', `/api/events/${a.id}/participants/${driverB.id}`);
	const a1 = await createStage(a.id, 'SS1'),
		b1 = await createStage(b.id, 'SS1'),
		a2 = await createStage(a.id, 'SS2');
	assert.deepEqual(
		(await get(`/api/bundle?event_id=${a.id}`)).drivers.map((d) => d.id),
		[driverA.id]
	);
	assert.equal((await get(`/api/bundle?event_id=${b.id}`)).drivers.length, 2);
	assert.deepEqual(
		(await get(`/api/stage?event_id=${a.id}`)).map((s) => s.id),
		[a1.id, a2.id]
	);
	await request('GET', '/api/bundle', undefined, 400);
	await assignGate(gate1, a1.id);
	await request('POST', '/api/start', { stage_id: a1.id, driver_id: driverB.id }, 400);
	const start = Date.now();
	await request(
		'POST',
		'/api/start',
		{ stage_id: a1.id, driver_id: driverA.id, ts_ms: start },
		201
	);
	await sleep(3);
	await pass(gate1, Date.now(), LEGACY_TAG);
	const closeA = await closeStage(a1.id);
	assert.equal(closeA.gateMovedToStageId, a2.id, 'handover skips interleaved other-event stage');
	assert.equal((await get(`/api/stage?event_id=${b.id}`))[0].is_closed, false);
	assert.equal(
		(await closeStage(a2.id)).gateMovedToStageId,
		null,
		'empty final stage releases gate'
	);
	assert.equal((await get('/api/gate')).find((g) => g.id === gate1).assigned_event_id, null);
	console.log(
		'PASS independent participants/stages, invalid participant, scoped handover and empty-stage close'
	);
	return { a, b, b1 };
}

async function verifyGateReuse(
	{ request, get, createEvent, setParticipants, createStage, closeStage, pass, configure, legacy },
	{ b1 }
) {
	const { driverA, gate1, champ } = legacy;
	const trainingA = await createEvent('training', 'Training A'),
		trainingB = await createEvent('training', 'Training B');
	for (const event of [trainingA, trainingB]) await setParticipants(event.id, [driverA.id]);
	await configure('training', trainingA.id, {
		gate_id: gate1,
		cooldown_ms: 0
	});
	await configure('training', trainingB.id, { gate_id: gate1 }, 409);
	await request('PATCH', `/api/gate/${gate1}`, { stage_id: b1.id }, 409);

	// A gate is moved in one go, and a refused move leaves it where it was.
	const holder = async () =>
		(await get('/api/gate')).find((gate) => gate.id === gate1).assigned_event_id;
	await configure('training', trainingB.id, { gate_id: gate1, move_gate: true });
	assert.equal(await holder(), trainingB.id);
	const closed = await createStage((await createEvent('rally', 'Closed')).id, 'SS1');
	await closeStage(closed.id);
	await request('PATCH', `/api/gate/${gate1}`, { stage_id: closed.id, move_gate: true }, 409);
	assert.equal(await holder(), trainingB.id, 'a refused move changes nothing');
	await configure('training', trainingA.id, { gate_id: gate1, move_gate: true });
	await sleep(3);
	const firstPass = Date.now();
	await pass(gate1, firstPass, LEGACY_TAG);
	await sleep(3);
	const latePass = Date.now();
	await sleep(3);
	await configure('training', trainingA.id, { gate_id: null });
	await configure('training', trainingB.id, {
		gate_id: gate1,
		cooldown_ms: 0
	});
	await sleep(3);
	const newPass = Date.now();
	await pass(gate1, newPass, LEGACY_TAG);
	const synced = await request('POST', '/api/gate-sync', {
		events: [{ gate_id: gate1, tag: LEGACY_TAG, timestamp_ms: latePass }]
	});
	assert.equal(synced.stored, 1);
	const trA = await get(`/api/training?event_id=${trainingA.id}`),
		trB = await get(`/api/training?event_id=${trainingB.id}`);
	assert.equal(trA.drivers[0].lap_count, 1, 'late upload remains in original training');
	assert.equal(trA.drivers[0].last_pass_ms, latePass);
	assert.equal(trB.drivers[0].lap_count, 0, 'reused gate does not inherit old laps');
	assert.equal(trB.drivers[0].last_pass_ms, newPass);
	await request('PATCH', `/api/events/${trainingA.id}`, { is_locked: true }, 400);
	await request(
		'POST',
		`/api/submit-rally?event_id=${trainingA.id}`,
		{ name: 'Invalid', championship_ids: [champ.id] },
		400
	);
	await configure('training', trainingB.id, { gate_id: null });
	console.log('PASS cross-mode exclusivity, saved training, late uploads and gate reuse');
}

async function verifySubmitAndLock({ base, request, get, db, legacy }, { a, b }) {
	const { champ } = legacy;
	const submitBody = { name: 'Rally A result', championship_ids: [champ.id] };
	const statuses = await Promise.all(
		[1, 2].map(() =>
			fetch(`${base}/api/submit-rally?event_id=${a.id}`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify(submitBody)
			}).then((r) => r.status)
		)
	);
	assert.deepEqual(statuses.sort(), [201, 409], 'concurrent submit produces exactly one snapshot');
	await request('POST', `/api/stage?event_id=${a.id}`, { name: 'Blocked' }, 409);
	await request('DELETE', `/api/clear-rally?event_id=${a.id}`, undefined, 409);
	await request('PUT', `/api/events/${a.id}/participants`, { driver_ids: [] }, 409);
	assert.equal((await get(`/api/events/${a.id}`)).event.is_locked, true);
	assert.equal((await db`SELECT id FROM submitted_rallies WHERE event_id=${a.id}`).length, 1);
	await request('PATCH', `/api/events/${a.id}`, { is_locked: false });
	await request('POST', `/api/submit-rally?event_id=${a.id}`, submitBody, 201);
	assert.equal((await db`SELECT id FROM submitted_rallies WHERE event_id=${a.id}`).length, 2);
	assert.equal((await get(`/api/stage?event_id=${b.id}`)).length, 1);
	console.log('PASS atomic submit, lock guards and explicit unlock/resubmit');
}

async function verifySimultaneousRallycross({
	request,
	get,
	createEvent,
	setParticipants,
	pass,
	configure,
	legacy
}) {
	const { driverA, gate1, gate2, champ } = legacy;
	const rxA = await createEvent('rallycross', 'RX A'),
		rxB = await createEvent('rallycross', 'RX B');
	const heatIds = [];
	for (const [event, gateId] of [
		[rxA, gate1],
		[rxB, gate2]
	]) {
		await setParticipants(event.id, [driverA.id]);
		await configure('rallycross', event.id, { gate_id: gateId, cooldown_ms: 0, required_laps: 1 });
		const heat = await request(
			'POST',
			`/api/rallycross/heat?event_id=${event.id}`,
			{ driver_ids: [driverA.id] },
			201
		);
		heatIds.push(heat.id);
		await request('POST', `/api/rallycross/heat/${heat.id}/start`);
	}
	await sleep(3);
	await pass(gate1, Date.now(), LEGACY_TAG);
	assert.notEqual((await get(`/api/rallycross?event_id=${rxA.id}`)).heats[0].closed_at, null);
	assert.equal((await get(`/api/rallycross?event_id=${rxB.id}`)).heats[0].closed_at, null);
	const board = await get(`/api/rallycross/leaderboard?event_id=${rxA.id}`);
	assert.equal(board.length, 1);
	await configure('rallycross', rxA.id, { gate_id: null });
	assert.deepEqual(
		await get(`/api/rallycross/leaderboard?event_id=${rxA.id}`),
		board,
		'release keeps completed RX results'
	);
	await request(
		'POST',
		`/api/rallycross/submit?event_id=${rxA.id}`,
		{ name: 'RX A result', championship_ids: [champ.id] },
		201
	);
	assert.equal((await get(`/api/events/${rxA.id}`)).event.is_locked, true);
	assert.equal((await get(`/api/rallycross?event_id=${rxB.id}`)).active_heat.id, heatIds[1]);
	console.log('PASS simultaneous RX, isolated auto-close and immutable history after gate release');
}
