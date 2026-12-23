import { SECOND_MS } from '$lib/domain/common/duration';

/** A gate that has not been heard from for this long counts as offline. */
export const GATE_ONLINE_WINDOW_MS = 30 * SECOND_MS;

const SHORT_ID_LENGTH = 8;

export function isGateOnline(gate: { last_seen: number }, nowMs = Date.now()): boolean {
	return nowMs - gate.last_seen < GATE_ONLINE_WINDOW_MS;
}

/** Display name of a gate: its name, or the start of its id while it has none. */
export function gateLabel(gate: { id: string; name: string | null }): string {
	return gate.name ?? gate.id.slice(0, SHORT_ID_LENGTH);
}
