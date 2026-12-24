/**
 * Migrations on an empty database, and on one that holds data from before
 * events existed (migration 024): history must survive, and replaying a
 * migration must not undo later changes.
 */
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

import { migrate } from './database.mjs';

const EVENTS_MIGRATION = 24;

/** Returns the legacy rows, which the event checks continue with. */
export async function verifyMigrations({ db, createDatabase }) {
	const fresh = await createDatabase('fresh_events');
	await migrate(fresh);
	assert.equal(
		(await fresh`SELECT id FROM events`).length,
		3,
		'fresh install creates migrated workspaces'
	);
	console.log('PASS fresh migrations');

	await migrate(db, (number) => number < EVENTS_MIGRATION);
	const [classA, classB] = await db`SELECT id FROM classes ORDER BY id`;
	const [driverA, driverB] =
		await db`INSERT INTO drivers(name,class_id,tag,rating) VALUES ('Legacy A',${classA.id},'LEGACY-A',1234),('Legacy B',${classB.id},'LEGACY-B',1456) RETURNING id,uuid`;
	const [legacyStage] = await db`INSERT INTO stages(name) VALUES ('Legacy SS1') RETURNING id`;
	const gate1 = randomUUID(),
		gate2 = randomUUID();
	await db`INSERT INTO gates(id,name,last_seen,created_at,stage_id) VALUES (${gate1},'Gate 1',${Date.now()},${Date.now()},${legacyStage.id}),(${gate2},'Gate 2',${Date.now()},${Date.now()},NULL)`;
	await db`UPDATE rallycross SET gate_id=${gate2},started_at=1000`;
	await db`UPDATE training SET gate_id=${gate2},started_at=1000`;
	await db`INSERT INTO gate_events(gate_id,tag,timestamp,synced_at) VALUES (${gate2},'LEGACY-A',2000,2000),(${gate2},'LEGACY-A',4000,4000)`;
	await db`UPDATE settings SET pinned_view='training'`;
	const [champ] =
		await db`INSERT INTO championships(name,created_at) VALUES ('Verification Cup',1000) RETURNING id`;
	const [snapshot] =
		await db`INSERT INTO submitted_rallies(name,submitted_at) VALUES ('Legacy snapshot',1000) RETURNING id`;
	await db`INSERT INTO championship_rallies(championship_id,rally_id) VALUES (${champ.id},${snapshot.id})`;
	await db`INSERT INTO rally_results(rally_id,driver_uuid,driver_name,class_id,class_name,stage_name,elapsed_ms) VALUES (${snapshot.id},${driverA.uuid},'Legacy A',${classA.id},'Group A','Legacy SS1',3000)`;
	await migrate(db, (number) => number >= EVENTS_MIGRATION);
	const migrated = await db`SELECT * FROM events ORDER BY id`;
	assert.equal(migrated.length, 3);
	assert.equal((await db`SELECT * FROM event_participants`).length, 6);
	assert.equal((await db`SELECT * FROM gate_event_events`).length, 4);
	assert.equal((await db`SELECT * FROM gate_assignments`).length, 2);
	assert.equal(
		Number((await db`SELECT rating FROM drivers WHERE id=${driverA.id}`)[0].rating),
		1234
	);
	assert.equal(
		(await db`SELECT elapsed_ms FROM rally_results WHERE rally_id=${snapshot.id}`)[0].elapsed_ms,
		'3000'
	);
	const legacyTraining = migrated.find((e) => e.type === 'training');
	assert.equal(
		(await db`SELECT pinned_event_id FROM settings`)[0].pinned_event_id,
		legacyTraining.id
	);
	await db`DELETE FROM event_participants WHERE event_id=${legacyTraining.id} AND driver_id=${driverB.id}`;
	await db`UPDATE settings SET pinned_event_id=NULL`;
	await migrate(db, (number) => number === EVENTS_MIGRATION);
	assert.equal((await db`SELECT * FROM events`).length, 3);
	assert.equal(
		(await db`SELECT * FROM event_participants`).length,
		5,
		'replay preserves changed membership'
	);
	assert.equal(
		(await db`SELECT pinned_event_id FROM settings`)[0].pinned_event_id,
		null,
		'replay preserves unpin'
	);
	assert.equal(
		(await db`SELECT * FROM championship_rallies WHERE rally_id=${snapshot.id}`).length,
		1
	);
	console.log('PASS legacy migration, historical results/ratings and replay preservation');
	return { driverA, driverB, gate1, gate2, champ, events: migrated };
}
