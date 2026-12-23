import type { RequestEvent } from '@sveltejs/kit';

import type { Sql } from '$lib/server/db';
import { requireId } from '$lib/server/http/params';

import {
	requireHeatEvent,
	requireMutableHeatEvent,
	requireMutableStageEvent,
	requireStageEvent
} from './eventContext';
import { assertEventSelection } from './eventSelection';

type NestedRequest = Pick<RequestEvent, 'params' | 'url'>;
/** The stage or heat in the URL, and the event it belongs to. */
export type NestedResource = { id: number; eventId: number };

function nestedResource(name: string, loadEvent: (id: number) => Promise<{ id: number }>) {
	return async ({ params, url }: NestedRequest): Promise<NestedResource> => {
		const id = requireId(params.id, `Invalid ${name} id`);
		const event = await loadEvent(id);
		assertEventSelection(url, event.id);
		return { id, eventId: event.id };
	};
}

/** The stage in `/api/stage/[id]/…`, for reading. */
export const requestedStage = nestedResource('stage', (id) => requireStageEvent(id));

/** The heat in `/api/rallycross/heat/[id]/…`, for reading. */
export const requestedHeat = nestedResource('heat', (id) => requireHeatEvent(id));

/** Like `requestedStage`, with the event locked for a change. */
export function requestedMutableStage(request: NestedRequest, tx: Sql): Promise<NestedResource> {
	return nestedResource('stage', (id) => requireMutableStageEvent(id, tx))(request);
}

/** Like `requestedHeat`, with the event locked for a change. */
export function requestedMutableHeat(request: NestedRequest, tx: Sql): Promise<NestedResource> {
	return nestedResource('heat', (id) => requireMutableHeatEvent(id, tx))(request);
}
