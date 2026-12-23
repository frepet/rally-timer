import { api } from '$lib/api/apiClient';
import type { Gate } from '$lib/contracts/gates';

export function fetchGates(): Promise<Gate[]> {
	return api.get('/api/gate');
}

/** Lets the gate time a rally stage. */
export function connectGate(gateId: string, stageId: number): Promise<void> {
	return api.patch(`/api/gate/${gateId}`, { stage_id: stageId });
}

/** Frees the gate from whichever event and stage it serves. */
export function disconnectGate(gateId: string): Promise<void> {
	return api.patch(`/api/gate/${gateId}`, { stage_id: null });
}
