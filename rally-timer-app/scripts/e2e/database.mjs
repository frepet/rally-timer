/** A disposable PostgreSQL in Docker, and the app's own migrations to fill it. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readdir } from 'node:fs/promises';
import postgres from 'postgres';

import { waitFor } from './support.mjs';

const IMAGE = 'postgres:16-alpine';
const DOCKER_TIMEOUT_MS = 120_000;
const MIGRATIONS = new URL('../../src/lib/server/migrations/', import.meta.url);

const docker = (...args) =>
	execFileSync('docker', args, { encoding: 'utf8', timeout: DOCKER_TIMEOUT_MS }).trim();

export async function startDatabase() {
	const container = `rally-events-test-${randomUUID()}`;
	const password = randomUUID();
	const clients = [];

	console.log(`Starting disposable PostgreSQL (Docker ${IMAGE})…`);
	const run = ['run', '--detach', '--rm', '--name', container];
	docker(...run, '--publish', '127.0.0.1::5432', '--env', `POSTGRES_PASSWORD=${password}`, IMAGE);

	async function stop() {
		await Promise.allSettled(clients.map((client) => client.end({ timeout: 2 })));
		docker('rm', '-f', container);
	}

	try {
		const port = Number(docker('port', container, '5432/tcp').split(':').at(-1));
		assert(Number.isInteger(port) && port > 0);
		const url = (name) => `postgres://postgres:${password}@127.0.0.1:${port}/${name}`;
		const connect = (name) => {
			const client = postgres(url(name), { onnotice: () => {}, connect_timeout: 2 });
			clients.push(client);
			return client;
		};
		const db = connect('postgres');
		await waitFor(() => db`SELECT 1`, 'PostgreSQL');

		/** A second, empty database on the same server. */
		async function createDatabase(name) {
			await db`CREATE DATABASE ${db(name)}`;
			return connect(name);
		}
		return { db, url: url('postgres'), createDatabase, stop };
	} catch (error) {
		await stop();
		throw error;
	}
}

/** Runs the migrations whose number is accepted, recording them as the app does. */
export async function migrate(db, accepts = () => true) {
	const files = (await readdir(MIGRATIONS)).filter((name) => /^\d{3}.*\.ts$/.test(name)).sort();
	await db`
		CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at BIGINT NOT NULL)
	`;
	for (const file of files.filter((name) => accepts(Number(name.slice(0, 3))))) {
		const { runMigration } = await import(new URL(file, MIGRATIONS).href);
		await db.begin(async (tx) => {
			await runMigration(tx);
			await tx`
				INSERT INTO schema_migrations(name, applied_at)
				VALUES (${file.slice(0, -'.ts'.length)}, ${Date.now()})
				ON CONFLICT DO NOTHING
			`;
		});
	}
}
