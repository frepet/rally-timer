/** Small helpers shared by the checks. */
import net from 'node:net';
import { once } from 'node:events';

const POLL_MS = 150;

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Tries again until `check` returns something truthy; an error counts as "not yet". */
export async function waitFor(check, label, timeout = 60_000) {
	const deadline = Date.now() + timeout;
	let last;
	while (Date.now() < deadline) {
		try {
			if (await check()) return;
		} catch (error) {
			last = error;
		}
		await sleep(POLL_MS);
	}
	throw new Error(`Timed out waiting for ${label}: ${last?.message ?? ''}`);
}

export async function freePort() {
	const socket = net.createServer();
	socket.listen(0, '127.0.0.1');
	await once(socket, 'listening');
	const { port } = socket.address();
	socket.close();
	await once(socket, 'close');
	return port;
}
