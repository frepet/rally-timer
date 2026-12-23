import type { GatePassMessage } from '$lib/contracts/gates';
import type { StageFlowMessage } from '$lib/contracts/rally';
import { SECOND_MS } from '$lib/domain/common/duration';

import { eventApiUrl } from './eventUrl';

const RECONNECT_DELAY_MS = 3 * SECOND_MS;

type Handlers<T> = { onmessage: (message: T) => void; onopen?: () => void };

/**
 * Listens to a server-sent event stream until the returned function is called.
 * The browser reconnects by itself after a lost connection, but gives up when
 * the server answers with an error, as it does during a deploy.
 */
function subscribe<T>(url: string, { onmessage, onopen }: Handlers<T>): () => void {
	let source: EventSource;
	let retry: ReturnType<typeof setTimeout> | undefined;

	function connect(): void {
		source = new EventSource(url);
		source.onopen = () => onopen?.();
		source.onmessage = (event) => onmessage(JSON.parse(event.data) as T);
		source.onerror = () => {
			if (source.readyState === EventSource.CLOSED) retry = setTimeout(connect, RECONNECT_DELAY_MS);
		};
	}
	connect();
	return () => {
		clearTimeout(retry);
		source.close();
	};
}

/** Every gate pass as it arrives, or only those of one event. */
export function onGatePass(handler: (pass: GatePassMessage) => void, eventId?: number): () => void {
	const url = '/api/gate-events/stream';
	return subscribe(eventId === undefined ? url : eventApiUrl(url, eventId), { onmessage: handler });
}

/** Changes to a stage's start schedule. `onopen` also runs after every reconnect. */
export function onStageFlow(stageId: number, handlers: Handlers<StageFlowMessage>): () => void {
	return subscribe(`/api/stage/${stageId}/flow/stream`, handlers);
}
