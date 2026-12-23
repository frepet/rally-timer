import { SECOND_MS } from '$lib/domain/common/duration';

/** Keeps proxies from closing an idle stream. */
const PING_INTERVAL_MS = 15 * SECOND_MS;

const HEADERS = {
	'Content-Type': 'text/event-stream',
	'Cache-Control': 'no-cache',
	Connection: 'keep-alive',
	// Stops nginx from holding messages back.
	'X-Accel-Buffering': 'no'
};

/**
 * A server-sent events response. `subscribe` receives a function that sends one
 * message and returns how to unsubscribe, which happens when the client leaves.
 */
export function eventStream<Message>(
	subscribe: (send: (message: Message) => void) => () => void
): Response {
	const encoder = new TextEncoder();
	let stop = (): void => {};

	const stream = new ReadableStream<Uint8Array>({
		start(controller) {
			const write = (text: string): void => {
				try {
					controller.enqueue(encoder.encode(text));
				} catch {
					// The client is gone but `cancel` has not run.
					stop();
				}
			};
			const unsubscribe = subscribe((message) => write(`data: ${JSON.stringify(message)}\n\n`));
			const ping = setInterval(() => write(': ping\n\n'), PING_INTERVAL_MS);
			stop = () => {
				clearInterval(ping);
				unsubscribe();
			};
			write(': connected\n\n');
		},
		cancel() {
			stop();
		}
	});
	return new Response(stream, { headers: HEADERS });
}
