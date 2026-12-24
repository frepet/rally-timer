import { api } from '$lib/api/apiClient';
import type { Gate, GateStatus } from '$lib/contracts/gates';

export function fetchGates(): Promise<Gate[]> {
	return api.get('/api/gate');
}

/** Lets the gate time a rally stage; `move` takes it from the event or stage that holds it. */
export function connectGate(gateId: string, stageId: number, move: boolean): Promise<void> {
	return api.patch(`/api/gate/${gateId}`, { stage_id: stageId, move_gate: move });
}

/** Frees the gate from whichever event and stage it serves. */
export function disconnectGate(gateId: string): Promise<void> {
	return api.patch(`/api/gate/${gateId}`, { stage_id: null });
}

/** Null removes the name, so that the gate is known by its id. */
export function renameGate(gateId: string, name: string | null): Promise<void> {
	return api.patch(`/api/gate/${gateId}`, { name });
}

/** Decides whether passes from the gate are recorded. */
export function setGateStatus(
	gateId: string,
	status: Exclude<GateStatus, 'pending'>
): Promise<void> {
	return api.patch(`/api/gate/${gateId}`, { status });
}

export function deleteGate(gateId: string): Promise<void> {
	return api.delete(`/api/gate/${gateId}`);
}
