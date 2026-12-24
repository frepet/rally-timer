/**
 * What gates and other clients rely on: response shapes, clean 4xx answers
 * for bad input, uploads that can be repeated, and how a gate is admitted.
 */
import assert from 'node:assert/strict';
import { generateKeyPairSync, randomUUID } from 'node:crypto';

export async function verifyApiContract(context) {
	const gate = await verifyGateAdmission(context);
	await verifyBadInput(context);
	await verifyRepeatedUploads(context, gate);
	await verifyConcurrentClose(context);
}

async function verifyGateAdmission({ request, get, pass }) {
	const id = randomUUID();
	const { publicKey } = generateKeyPairSync('ed25519');
	const public_key = publicKey.export({ type: 'spki', format: 'pem' });
	const status = async () => (await get('/api/gate')).find((gate) => gate.id === id).status;

	const registered = await request('POST', '/api/gate', { id, name: 'New', public_key }, 201);
	assert.equal(registered.status, 'pending');
	assert.equal(await status(), 'pending');
	assert.equal((await request('PATCH', `/api/gate/${id}`, { status: 'accepted' })).updated, true);
	assert.equal(await status(), 'accepted');
	await request('PATCH', `/api/gate/${randomUUID()}`, { name: 'Unknown' }, 404);
	await request('DELETE', `/api/gate/${randomUUID()}`, undefined, 404);
	const again = await request('POST', '/api/gate', { id, public_key });
	assert.equal(again.status, 'accepted', 'a gate registers again at every start');
	const stranger = generateKeyPairSync('ed25519').publicKey.export({ type: 'spki', format: 'pem' });
	await request('POST', '/api/gate', { id, public_key: stranger }, 409);
	assert.equal(typeof (await pass(id, Date.now(), 'CONTRACT')).event_id, 'number');
	console.log('PASS gate registration and acceptance');
	return id;
}

async function verifyBadInput({ base, request, get, createEvent, createStage }) {
	const url = '/api/championship/not-a-uuid/standings';
	await request('GET', url, undefined, 400);
	const text = await (await fetch(base + url)).text();
	assert.doesNotMatch(text, /invalid input syntax|postgres|syntax error/i);
	await request('GET', '/api/events/9999999999', undefined, 400);
	await request('POST', '/api/events', { type: 'rally', name: ' ' }, 400);
	await request('POST', '/api/class', { name: 'Too eager', start_priority: 9999999999 }, 400);
	const nowhere = { name: 'Lost', tag: randomUUID(), class_id: 2147483647 };
	const refusal = await request('POST', '/api/driver', nowhere, 400);
	assert.equal(refusal.message, 'Class not found');

	const [cls] = await get('/api/class');
	const driver = { name: 'Same tag', class_id: cls.id, tag: `TAKEN-${randomUUID()}` };
	await request('POST', '/api/driver', driver, 201);
	await request('POST', '/api/driver', driver, 409);
	const event = await createEvent('rally', 'Same stage name');
	await createStage(event.id, 'SS1');
	await request('POST', `/api/stage?event_id=${event.id}`, { name: 'SS1' }, 409);
	const name = `Same championship ${randomUUID()}`;
	await request('POST', '/api/championship', { name }, 201);
	await request('POST', '/api/championship', { name }, 409);
	console.log('PASS bad input and duplicates are refused without database details');
}

async function verifyRepeatedUploads({ request }, gate) {
	const upload = (gate_id, count) => ({
		events: Array.from({ length: count }, (_, i) => ({ gate_id, timestamp_ms: i + 1, tag: 'SYNC' }))
	});
	const sync = (body, expected) => request('POST', '/api/gate-sync', body, expected);

	const first = await sync(upload(gate, 2));
	assert.deepEqual([first.stored, first.failed], [2, 0]);
	assert.equal((await sync(upload(gate, 2))).stored, 0, 'a repeated upload stores nothing');
	assert.equal((await sync(upload(randomUUID(), 1))).skipped, 1, 'an unknown gate is skipped');
	await sync(upload(gate, 1500), 400);
	console.log('PASS repeated, unknown and oversized gate uploads');
}

async function verifyConcurrentClose({
	request,
	get,
	createEvent,
	createStage,
	setParticipants,
	closeStage,
	db
}) {
	const drivers = await db`SELECT id FROM drivers ORDER BY id LIMIT 2`;
	const event = await createEvent('rally', 'Concurrent close');
	await setParticipants(
		event.id,
		drivers.map((driver) => driver.id)
	);
	const stage = await createStage(event.id, 'SS1');
	for (const { id } of drivers)
		await request('POST', '/api/start', { stage_id: stage.id, driver_id: id }, 201);

	await Promise.allSettled(Array.from({ length: 5 }, () => closeStage(stage.id)));
	const finishes = (await get(`/api/stage/${stage.id}/events`)).filter(
		(entry) => entry.kind === 'finish'
	);
	assert.equal(finishes.length, drivers.length, 'one DNF finish per driver');
	assert.equal(new Set(finishes.map((finish) => finish.tag)).size, drivers.length);
	console.log('PASS concurrent closes record one DNF per driver');
}
