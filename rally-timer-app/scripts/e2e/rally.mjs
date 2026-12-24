/**
 * A three-stage rally: a driver who is sent back to the start, a penalty on the
 * finish that counts, a DNF replaced by an estimated time and a missed stage,
 * all the way to the championship.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

import { assertRatingsSaved } from './ratings.mjs';

const S = 1000;

export async function verifyRally({
	request,
	get,
	createEvent,
	setParticipants,
	createStage,
	closeStage,
	assignGate,
	pass,
	db
}) {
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
