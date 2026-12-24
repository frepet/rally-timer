import { SECOND_MS } from '$lib/domain/common/duration';
import { sql } from '$lib/server/db';
import { log } from '$lib/server/log';

const MIN_RETRY_MS = SECOND_MS;
const MAX_RETRY_MS = 30 * SECOND_MS;

export type PgChannel<Message> = {
	/** Sends `message` to the listeners in every replica of the app. */
	send(message: Message): Promise<void>;
	/** Returns how to stop listening. */
	subscribe(listener: (message: Message) => void): () => void;
};

/** A typed message channel between replicas, on top of PostgreSQL LISTEN/NOTIFY. */
export function pgChannel<Message>(name: string): PgChannel<Message> {
	const listeners = new Set<(message: Message) => void>();
	let listening = false;
	let retryDelayMs = MIN_RETRY_MS;

	function deliver(payload: string): void {
		let message: Message;
		try {
			message = JSON.parse(payload) as Message;
		} catch (e) {
			log.warn('Malformed channel message', { channel: name, error: String(e) });
			return;
		}
		for (const listener of listeners) {
			try {
				listener(message);
			} catch (e) {
				log.warn('Channel listener failed', { channel: name, error: String(e) });
				listeners.delete(listener);
			}
		}
	}

	// Deferred until somebody listens, so that nothing needs a database during the build.
	async function ensureListening(): Promise<void> {
		if (listening) return;
		listening = true;
		try {
			await sql.listen(name, deliver);
			retryDelayMs = MIN_RETRY_MS;
		} catch (e) {
			log.error('Channel LISTEN failed', { channel: name, error: String(e) });
			listening = false;
			// Connected clients would otherwise silently stop receiving messages.
			if (listeners.size > 0) {
				setTimeout(ensureListening, retryDelayMs);
				retryDelayMs = Math.min(retryDelayMs * 2, MAX_RETRY_MS);
			}
		}
	}

	return {
		async send(message) {
			await sql.notify(name, JSON.stringify(message));
		},
		subscribe(listener) {
			listeners.add(listener);
			void ensureListening();
			return () => listeners.delete(listener);
		}
	};
}
