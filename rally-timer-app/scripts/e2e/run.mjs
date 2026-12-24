/**
 * End-to-end checks of the built app against a real PostgreSQL. Starts both,
 * runs every check in order and removes them again, also when something fails.
 * Never connects to the caller's database.
 */
import { verifyApiContract } from './api-contract.mjs';
import { startDatabase } from './database.mjs';
import { verifyEvents } from './events.mjs';
import { verifyMigrations } from './migrations.mjs';
import { verifyRally } from './rally.mjs';
import { verifyRallycross } from './rallycross.mjs';
import { verifyRelay } from './relay.mjs';
import { createClient, startServer } from './server.mjs';
import { verifyTraining } from './training.mjs';
import { verifyUi } from './ui.mjs';

let database;
let server;
let stopping;

function cleanup() {
	stopping ??= (async () => {
		await server?.stop();
		await database?.stop();
	})();
	return stopping;
}
for (const signal of ['SIGINT', 'SIGTERM'])
	process.once(signal, () => void cleanup().finally(() => process.exit(130)));

try {
	database = await startDatabase();
	const { db } = database;
	const legacy = await verifyMigrations(database);

	server = await startServer(database.url);
	const api = createClient(server.base);
	await verifyEvents({ ...api, base: server.base, db, legacy });
	await verifyApiContract({ ...api, base: server.base, db });
	await verifyRally({ ...api, db });
	await verifyTraining({ ...api, db });
	await verifyRallycross({ ...api, db });
	await verifyRelay({ ...api, db });
	await verifyUi({ ...api, base: server.base });
	console.log('All end-to-end checks passed.');
} catch (error) {
	console.error(error);
	if (server) console.error(`Server output (last part):\n${server.logs()}`);
	process.exitCode = 1;
} finally {
	await cleanup();
}
