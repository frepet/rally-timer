/** The built app, running without authentication, and a client for its API. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

import { freePort, sleep, waitFor } from './support.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const LOG_LENGTH = 16_000;
const STOP_GRACE_MS = 2000;
const REQUEST_TIMEOUT_MS = 15_000;

export async function startServer(databaseUrl) {
	const port = await freePort();
	const base = `http://127.0.0.1:${port}`;
	let logs = '';
	const server = spawn(process.execPath, ['build'], {
		cwd: ROOT,
		env: {
			...process.env,
			HOST: '127.0.0.1',
			PORT: String(port),
			DATABASE_URL: databaseUrl,
			SKIP_AUTH: 'true',
			PUBLIC_SKIP_AUTH: 'true',
			// Authentication can't be skipped in production.
			NODE_ENV: 'development'
		},
		stdio: ['ignore', 'pipe', 'pipe']
	});
	for (const stream of [server.stdout, server.stderr])
		stream.on('data', (chunk) => {
			logs = (logs + chunk).slice(-LOG_LENGTH);
		});

	async function stop() {
		if (server.exitCode !== null) return;
		server.kill('SIGTERM');
		await Promise.race([once(server, 'exit'), sleep(STOP_GRACE_MS)]);
		if (server.exitCode === null) server.kill('SIGKILL');
	}

	try {
		await waitFor(async () => (await fetch(`${base}/api/events`)).ok, 'the server');
	} catch (error) {
		await stop();
		throw new Error(`${error.message}\n${logs}`, { cause: error });
	}
	return { base, stop, logs: () => logs };
}

/** Requests that fail the run unless the server answers with the expected status. */
export function createClient(base) {
	async function request(method, url, body, expected = 200) {
		const response = await fetch(base + url, {
			method,
			headers: body === undefined ? {} : { 'content-type': 'application/json' },
			body: body === undefined ? undefined : JSON.stringify(body),
			signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
		});
		const text = await response.text();
		assert.equal(response.status, expected, `${method} ${url}: ${text.slice(0, 1000)}`);
		return text ? JSON.parse(text) : null;
	}
	return {
		request,
		get: (url) => request('GET', url),
		createEvent: (type, name) => request('POST', '/api/events', { type, name }, 201),
		setParticipants: (id, driverIds) =>
			request('PUT', `/api/events/${id}/participants`, { driver_ids: driverIds }),
		createStage: (eventId, name) =>
			request('POST', `/api/stage?event_id=${eventId}`, { name }, 201),
		closeStage: (id) => request('POST', `/api/stage/${id}/close`),
		assignGate: (gateId, stageId) => request('PATCH', `/api/gate/${gateId}`, { stage_id: stageId }),
		pass: (gateId, timestampMs, tag) =>
			request('POST', '/api/gate-event', { gate_id: gateId, timestamp_ms: timestampMs, tag }, 201),
		configure: (type, eventId, body, expected) =>
			request('PATCH', `/api/${type}?event_id=${eventId}`, body, expected)
	};
}
