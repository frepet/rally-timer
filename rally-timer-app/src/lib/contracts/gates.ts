import type { EventType } from '$lib/domain/events/events';

export type GateStatus = 'pending' | 'accepted' | 'rejected';

/** `GET /api/gate` */
export type Gate = {
	id: string;
	name: string | null;
	last_seen: number;
	created_at: number;
	status: GateStatus;
	/** The open stage the gate times, if any. */
	stage_id: number | null;
	stage_name: string | null;
	/** The event the gate is connected to, if any. */
	assigned_event_id: number | null;
	assigned_event_name: string | null;
	assigned_event_type: EventType | null;
};

/** A gate pass as sent on `GET /api/gate-events/stream`. */
export type GatePassMessage = {
	/** The event the pass was captured for; null for an unconnected gate. */
	event_id: number | null;
	gate_id: string;
	tag: string;
	rssi: number | null;
	timestamp_ms: number;
};

/** The gate chosen to time an event, as `PATCH /api/training` and its siblings accept it. */
export type EventGateChoice = {
	/** Null disconnects the current one. */
	gate_id: string | null;
	/** Takes the gate from the event or stage that holds it. */
	move_gate?: boolean;
};
