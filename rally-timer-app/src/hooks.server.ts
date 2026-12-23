import type { Handle, HandleServerError } from '@sveltejs/kit';

import { log } from '$lib/server/log';
import { runMigrations } from '$lib/server/migrate';

// Started lazily on the first request (not at module import) so that building
// the app never requires a database. All requests wait for migrations.
let migrationsReady: Promise<void> | undefined;

export const handle: Handle = async ({ event, resolve }) => {
	migrationsReady ??= runMigrations().catch((e) => {
		log.error('Migration failed, crashing', { error: String(e) });
		process.exit(1);
	});
	await migrationsReady;
	return resolve(event);
};

// Sanitises unexpected (non-HttpError) failures: the full error is logged
// server-side with a correlation id, the client only sees a generic message
// so raw Postgres/internal details never leak in the response body.
// Unmatched routes (404) are not logged: they are almost all scanners probing
// for /.env, /.git and the like, and would bury real errors.
export const handleError: HandleServerError = ({ error, event, status, message }) => {
	if (status === 404) return { message };
	const id = crypto.randomUUID();
	log.error('Unhandled request error', {
		id,
		status,
		method: event.request.method,
		path: event.url.pathname,
		error: error instanceof Error ? error.stack : String(error)
	});
	return { message: status === 500 ? 'Internal error' : message, id };
};
