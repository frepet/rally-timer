/**
 * Free practice: choosing a gate starts a session, passes become laps, one
 * pass can be taken out again, a restart hides what came before and the
 * session is saved.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const S = 1000;
const COOLDOWN = 5 * S;

export async function verifyTraining({ request, get, createEvent, configure, pass, db }) {
	const run = randomUUID().slice(0, 6);
	const gate = randomUUID();
	const tag = `TRAIN-${run}`;
	const [cls] = await db`SELECT id, name FROM classes ORDER BY id LIMIT 1`;
	await db`INSERT INTO drivers(name, class_id, tag) VALUES ('Trainee', ${cls.id}, ${tag})`;
	await db`
		INSERT INTO gates(id, name, last_seen, created_at)
		VALUES (${gate}, 'Training gate', ${Date.now()}, ${Date.now()})
	`;
	const event = await createEvent('training', `Training ${run}`);
	const url = `/api/training?event_id=${event.id}`;

	const empty = await get(url);
	assert.deepEqual([empty.gate_id, empty.started_at, empty.drivers], [null, null, []]);

	await configure('training', event.id, { gate_id: gate, cooldown_ms: COOLDOWN });
	const { started_at: start, ...session } = await get(url);
	assert.ok(start > 0, 'choosing a gate starts the session');
	assert.equal(session.gate_name, 'Training gate');
	assert.equal(session.cooldown_ms, COOLDOWN);

	// The first pass starts the clock; the third is a double read within the cooldown.
	const passes = [];
	for (const offset of [10, 70, 71, 140]) passes.push(await pass(gate, start + offset * S, tag));
	const [driver] = (await get(url)).drivers;
	assert.deepEqual(
		[driver.driver_name, driver.class_name, driver.lap_count, driver.best_lap_ms],
		['Trainee', cls.name, 2, 60 * S]
	);

	const lastPass = `/api/training/event/${passes.at(-1).event_id}?event_id=${event.id}`;
	await request('DELETE', lastPass);
	assert.equal((await get(url)).drivers[0].lap_count, 1, 'the lap goes with its pass');
	await request('DELETE', lastPass, undefined, 404);

	const earlierPass = `/api/training/event/${passes[1].event_id}?event_id=${event.id}`;
	await db`UPDATE events SET is_locked = true WHERE id = ${event.id}`;
	await request('DELETE', earlierPass, undefined, 409);
	await db`UPDATE events SET is_locked = false WHERE id = ${event.id}`;

	const cleared = await request('DELETE', url);
	assert.ok(cleared.cleared && cleared.started_at >= start);
	assert.equal((await get(url)).gate_id, gate, 'a restart keeps the gate');

	const { started_at: restart } = await get(url);
	// Later than every pass above: those lie ahead of the clock, so also after the restart.
	await pass(gate, restart + 300 * S, tag);
	await pass(gate, restart + 345 * S, tag);
	const shown = (await get(url)).drivers;
	assert.equal(shown[0].last_lap_ms, 45 * S);
	await configure('training', event.id, { gate_id: null });
	const championship = await request('POST', '/api/championship', { name: `Practice ${run}` }, 201);
	const { id } = await request(
		'POST',
		`/api/submit-training?event_id=${event.id}`,
		{ championship_ids: [championship.id] },
		201
	);
	const { training_results } = await get(`/api/submitted-rally/${id}`);
	assert.deepEqual(training_results, shown, 'saved as they were shown');
	await request('PATCH', `/api/events/${event.id}`, { name: 'Renamed' }, 409);
	console.log('PASS training session, laps, removed pass, restart and submission');
}
