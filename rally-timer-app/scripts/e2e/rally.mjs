/**
 * A three-stage rally: a driver who is sent back to the start, a penalty on the
 * finish that counts, a DNF replaced by an estimated time and a missed stage,
 * all the way to the championship. Then corrections of a closed stage.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

import { assertRatingsSaved } from './ratings.mjs';

const S = 1000;

export async function verifyRally(context) {
	const field = await createField(context.db);
	await verifyWholeRally(context, field);
	await verifyCorrections(context, field);
	await verifyStartSequence(context, field);
	await verifyNewTag(context, field);
	await verifyEnteredAgain(context, field);
}

/** A gate and two drivers of the same class. */
async function createField(db) {
	const run = randomUUID().slice(0, 6);
	const gate = randomUUID();
	await db`
		INSERT INTO gates(id, name, last_seen, created_at)
		VALUES (${gate}, 'Rally gate', ${Date.now()}, ${Date.now()})
	`;
	const [cls] = await db`SELECT id FROM classes ORDER BY id LIMIT 1`;
	const [fast, slow] = await db`
		INSERT INTO drivers(name, class_id, tag)
		VALUES ('Fast', ${cls.id}, ${`FAST-${run}`}), ('Slow', ${cls.id}, ${`SLOW-${run}`})
		RETURNING id, uuid, tag
	`;
	return { run, gate, fast, slow };
}

async function verifyWholeRally(
	{ request, get, createEvent, setParticipants, createStage, closeStage, assignGate, pass, db },
	{ run, gate, fast, slow }
) {
	const event = await createEvent('rally', `Rally ${run}`);
	await setParticipants(event.id, [fast.id, slow.id]);
	const first = await createStage(event.id, 'SS1');
	const second = await createStage(event.id, 'SS2');
	const third = await createStage(event.id, 'SS3');
	const start = (stage, driver, ts_ms) =>
		request('POST', '/api/start', { stage_id: stage.id, driver_id: driver.id, ts_ms }, 201);
	const finishers = (stage) => get(`/api/stage/${stage.id}/finishers`);
	const begin = Date.now();

	await assignGate(gate, first.id);
	await start(first, fast, begin);
	await start(first, slow, begin);
	await pass(gate, begin + 20 * S, fast.tag);
	await pass(gate, begin + 50 * S, slow.tag);
	// Fast is sent back to the start: only what follows counts.
	await start(first, fast, begin + 100 * S);
	await pass(gate, begin + 140 * S, fast.tag);

	const counted = (await finishers(first)).find((finish) => finish.driver_id === fast.id);
	assert.equal(counted.timestamp, begin + 140 * S, 'a penalty goes on the finish that counts');
	await request('PATCH', `/api/finish/${counted.finish_event_id}`, { penalty_ms: 5 * S });
	await closeStage(first.id);

	// The gate moved on by itself. Fast never finishes the second stage.
	await start(second, fast, begin + 200 * S);
	await start(second, slow, begin + 200 * S);
	await pass(gate, begin + 300 * S, slow.tag);
	await closeStage(second.id);
	assert.equal((await finishers(second)).length, 1);

	// Fast needs 40 s where Slow needs 50 s, so 80 s where Slow needs 100 s.
	const fixed = await request('POST', '/api/fix-dnf', {
		stage_id: second.id,
		driver_tag: fast.tag
	});
	assert.equal(fixed.estimated_ms, 80 * S);
	assert.equal(fixed.new_timestamp, begin + 280 * S);

	// Fast misses the third stage: Slow's time plus the penalty of 30 s.
	await start(third, slow, begin + 400 * S);
	await pass(gate, begin + 460 * S, slow.tag);
	await closeStage(third.id);
	const addMissing = () => request('POST', `/api/add-missing-dnfs?event_id=${event.id}`);
	assert.deepEqual(await addMissing(), { startsAdded: 1, dnfsAdded: 1 });
	assert.deepEqual(await addMissing(), { startsAdded: 0, dnfsAdded: 0 }, 'only once');

	// Entered again after their start was deleted, they get the same time, not a leftover one.
	const [entered] = await db`
		SELECT id FROM start_events WHERE stage_id = ${third.id} AND driver_id = ${fast.id}
	`;
	await request('DELETE', `/api/start/${entered.id}`, undefined, 204);
	assert.deepEqual(await addMissing(), { startsAdded: 1, dnfsAdded: 1 });

	// A driver who leaves the event keeps their results, on screen as when submitted.
	await setParticipants(event.id, [slow.id]);
	const { drivers } = await get(`/api/bundle?event_id=${event.id}`);
	assert.deepEqual(
		drivers.map((driver) => driver.name),
		['Fast', 'Slow']
	);

	const championship = await request('POST', '/api/championship', { name: `Cup ${run}` }, 201);
	const { id } = await request(
		'POST',
		`/api/submit-rally?event_id=${event.id}`,
		{ championship_ids: [championship.id] },
		201
	);
	const totals = await db`
		SELECT driver_uuid::text AS uuid, SUM(elapsed_ms)::int AS total FROM rally_results
		WHERE rally_id = ${id} GROUP BY driver_uuid
	`;
	assert.deepEqual(Object.fromEntries(totals.map((row) => [row.uuid, row.total])), {
		[fast.uuid]: (40 + 5 + 80 + 90) * S,
		[slow.uuid]: (50 + 100 + 60) * S
	});

	const submission = await get(`/api/submitted-rally/${id}`);
	assert.deepEqual(submission.championships, [{ id: championship.id, name: championship.name }]);
	assert.deepEqual(
		submission.results
			.filter((result) => result.driver_uuid === fast.uuid)
			.map(({ stage_name, elapsed_ms, dnf, synthetic }) => [stage_name, elapsed_ms, dnf, synthetic])
			.sort(),
		[
			['SS1', 45 * S, false, false],
			['SS2', 80 * S, false, true],
			['SS3', 90 * S, true, false]
		]
	);
	// Fast won the stages that both completed; a DNF does not affect ratings.
	await assertRatingsSaved(db, submission, 'Fast', 'Slow');
	const standings = await get(`/api/championship/${championship.id}/standings`);
	assert.deepEqual(
		standings.map(({ driver_name, total_points }) => [driver_name, total_points]),
		[
			['Slow', 2],
			['Fast', 1]
		]
	);
	console.log(
		'PASS rally restart, penalty, handover, estimated time, missed stage, ratings and standings'
	);
}

/** On a closed stage everyone who started keeps a time, whatever is corrected. */
async function verifyCorrections(
	{ request, get, createEvent, setParticipants, createStage, closeStage, assignGate, pass },
	{ run, gate, fast, slow }
) {
	const event = await createEvent('rally', `Corrections ${run}`);
	await setParticipants(event.id, [fast.id, slow.id]);
	const stage = await createStage(event.id, 'SS1');
	await assignGate(gate, stage.id);
	const begin = Date.now();
	const start = (driver, ts_ms) =>
		request('POST', '/api/start', { stage_id: stage.id, driver_id: driver.id, ts_ms }, 201);
	for (const driver of [fast, slow]) await start(driver, begin);
	await pass(gate, begin + 40 * S, fast.tag);
	await pass(gate, begin + 50 * S, slow.tag);
	await closeStage(stage.id);

	const finishOfFast = async () => {
		const events = await get(`/api/stage/${stage.id}/events`);
		const finishes = events.filter(({ kind, tag }) => kind === 'finish' && tag === fast.tag);
		assert.equal(finishes.length, 1, 'one finish, real or DNF');
		return { ...finishes[0], seconds: (finishes[0].timestamp - begin) / S };
	};

	// Slow's 50 s plus the penalty of 30 s, measured from the latest start.
	await request('DELETE', `/api/finish/${(await finishOfFast()).id}`, undefined, 204);
	assert.equal((await finishOfFast()).seconds, 80, 'a DNF replaces the deleted finish');
	await start(fast, begin + 60 * S);
	assert.equal((await finishOfFast()).seconds, 140, 'the DNF follows a restart');
	await request('PATCH', `/api/finish/${(await finishOfFast()).id}`, {
		timestamp: begin + 150 * S
	});
	assert.equal((await finishOfFast()).seconds, 150, 'a DNF keeps the time it is given');

	const { scheduled } = await get(`/api/stage/${stage.id}/schedule`);
	assert.deepEqual(
		scheduled.map(({ driver_id, ts_ms }) => [driver_id, (ts_ms - begin) / S]),
		[
			[slow.id, 0],
			[fast.id, 60]
		],
		'a restart replaces the earlier start'
	);
	// Stopping the start sequence takes away the start ahead, and the DNF it had.
	const late = await createStage(event.id, 'SS2');
	await request(
		'POST',
		'/api/start',
		{ stage_id: late.id, driver_id: fast.id, ts_ms: Date.now() + 600 * S },
		201
	);
	await closeStage(late.id);
	assert.equal((await get(`/api/stage/${late.id}/events`)).length, 2, 'a start and a DNF');
	await request('POST', `/api/stage/${late.id}/stop`);
	assert.deepEqual(await get(`/api/stage/${late.id}/events`), []);
	console.log(
		'PASS rally corrections: deleted finish, restart, moved DNF and cancelled start on a closed stage'
	);
}

/** Classes start one at a time, and nobody gets a second start. */
async function verifyStartSequence(
	{ request, get, createEvent, setParticipants, createStage, closeStage, db },
	{ run, fast, slow }
) {
	const [urgent] = await db`
		INSERT INTO classes(name, start_priority) VALUES (${`Urgent ${run}`}, 1000) RETURNING id
	`;
	const [early] = await db`
		INSERT INTO drivers(name, class_id, tag) VALUES ('Early', ${urgent.id}, ${`EARLY-${run}`})
		RETURNING id
	`;
	const event = await createEvent('rally', `Start sequence ${run}`);
	await setParticipants(event.id, [fast.id, slow.id, early.id]);
	const stage = await createStage(event.id, 'SS1');
	const GAP_S = 30;
	const startNext = async (status) => {
		const body = { gap_seconds: GAP_S, lead_in_seconds: 600 };
		return (await request('POST', `/api/stage/${stage.id}/start`, body, status)).scheduled;
	};
	const driverIds = (rows) => rows.map((row) => row.driver_id).sort((a, b) => a - b);
	const both = [fast.id, slow.id].sort((a, b) => a - b);

	assert.deepEqual(driverIds(await startNext(201)), [early.id], 'the class with priority first');
	const second = await startNext(201);
	assert.deepEqual(driverIds(second), both);
	assert.equal(Math.abs(second[1].ts_ms - second[0].ts_ms), GAP_S * S);
	assert.deepEqual(await startNext(200), [], 'nobody is left to start');

	await request('POST', `/api/stage/${stage.id}/stop`);
	const stopped = await get(`/api/stage/${stage.id}/schedule`);
	assert.deepEqual(stopped.scheduled, []);
	assert.equal(stopped.remaining.length, 3, 'those still ahead are due again');

	// Two admins pressing at once start one class each.
	const together = await Promise.all([startNext(201), startNext(201)]);
	assert.deepEqual(
		driverIds(together.flat()),
		[...both, early.id].sort((a, b) => a - b)
	);
	const starts = await get(`/api/stage/${stage.id}/events`);
	assert.equal(starts.length, 3, 'one start each');

	await request('POST', `/api/stage/${stage.id}/stop`);
	await closeStage(stage.id);
	await startNext(409);
	console.log('PASS rally start sequence: class order, gap, stop, two admins and a closed stage');
}

/** A car that gets a new tag keeps its times; a tag that was entered wrong takes them along. */
async function verifyNewTag(
	{ request, get, createEvent, setParticipants, createStage, closeStage, assignGate, pass },
	{ run, gate, fast, slow }
) {
	const event = await createEvent('rally', `New tag ${run}`);
	await setParticipants(event.id, [fast.id, slow.id]);
	const stage = await createStage(event.id, 'SS1');
	await assignGate(gate, stage.id);
	const begin = Date.now();
	for (const { id: driver_id } of [fast, slow])
		await request('POST', '/api/start', { stage_id: stage.id, driver_id, ts_ms: begin }, 201);
	await pass(gate, begin + 40 * S, fast.tag);
	await pass(gate, begin + 50 * S, slow.tag);
	await closeStage(stage.id);

	const setTag = (tag, keep_times) =>
		request('PATCH', `/api/driver/${fast.id}`, { tag, keep_times });
	const secondsWith = async (tag) =>
		(await get(`/api/stage/${stage.id}/events`))
			.filter((e) => e.kind === 'finish' && e.tag === tag)
			.map((e) => (e.timestamp - begin) / S);

	const newTag = `NEW-${run}`;
	await setTag(newTag, true);
	assert.deepEqual(await secondsWith(newTag), [40], 'the time follows to the new tag');
	await request('PATCH', `/api/driver/${fast.id}`, { tag: slow.tag, keep_times: true }, 409);
	assert.deepEqual(await secondsWith(newTag), [40], 'a refused tag changes nothing');

	const rightTag = `RIGHT-${run}`;
	await setTag(rightTag, false);
	assert.deepEqual(await secondsWith(newTag), [40], "another car's time stays with its tag");
	assert.deepEqual(await secondsWith(rightTag), [80], 'the driver has not finished, so a DNF');
	await setTag(fast.tag, true);
	assert.deepEqual(await secondsWith(fast.tag), [80], 'a DNF always follows the driver');
	console.log('PASS rally new tag: times kept, left behind, and a tag in use refused');
}

/** A driver who is deleted and entered again doesn't get the DNF of their first entry. */
async function verifyEnteredAgain(
	{ request, get, createEvent, setParticipants, createStage, closeStage, db },
	{ run, slow }
) {
	const [{ class_id }] = await db`SELECT class_id FROM drivers WHERE id = ${slow.id}`;
	const entry = { name: 'Twice', class_id, tag: `TWICE-${run}` };
	const first = await request('POST', '/api/driver', entry, 201);
	const event = await createEvent('rally', `Entered again ${run}`);
	await setParticipants(event.id, [first.id, slow.id]);
	const missed = await createStage(event.id, 'SS1');
	const driven = await createStage(event.id, 'SS2');
	const start = (stage, { id: driver_id }) =>
		request('POST', '/api/start', { stage_id: stage.id, driver_id }, 201);
	for (const stage of [missed, driven]) await start(stage, slow);
	await start(missed, first);
	await closeStage(missed.id);

	await request('DELETE', `/api/driver/${first.id}`, undefined, 204);
	const second = await request('POST', '/api/driver', entry, 201);
	await setParticipants(event.id, [second.id, slow.id]);
	await start(driven, second);
	const added = await request('POST', `/api/add-missing-dnfs?event_id=${event.id}`);
	assert.deepEqual(added, { startsAdded: 1, dnfsAdded: 1 });
	const log = await get(`/api/stage/${missed.id}/events`);
	assert.equal(log.filter((e) => e.kind === 'finish' && e.tag === entry.tag).length, 1);
	console.log('PASS rally driver entered again: no DNF left from before');
}
