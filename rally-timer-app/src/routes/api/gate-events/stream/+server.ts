import type { RequestEvent } from '@sveltejs/kit';

import type { GatePassMessage } from '$lib/contracts/gates';
import { requireEvent } from '$lib/server/events/eventContext';
import { eventStream } from '$lib/server/http/eventStream';
import { gatePassChannel } from '$lib/server/realtime/channels';

/** Gate passes as they are stored; only those of one event when `?event_id=` is given. */
export async function GET({ url }: RequestEvent): Promise<Response> {
	const eventId = url.searchParams.has('event_id') ? (await requireEvent(url)).id : null;
	return eventStream<GatePassMessage>((send) =>
		gatePassChannel.subscribe((pass) => {
			if (eventId === null || pass.event_id === eventId) send(pass);
		})
	);
}
