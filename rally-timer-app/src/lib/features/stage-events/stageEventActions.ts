import { api } from '$lib/api/apiClient';
import type { StageTimingEvent } from '$lib/contracts/rally';

type EventKey = Pick<StageTimingEvent, 'kind' | 'id'>;

const recordPath = ({ kind, id }: EventKey): string => `/api/${kind}/${id}`;

export function fetchStageEvents(stageId: number): Promise<StageTimingEvent[]> {
	return api.get(`/api/stage/${stageId}/events`);
}

export function moveStageEvent(event: EventKey, timestamp: number): Promise<void> {
	return api.patch(recordPath(event), { timestamp });
}

export function deleteStageEvent(event: EventKey): Promise<void> {
	return api.delete(recordPath(event));
}
