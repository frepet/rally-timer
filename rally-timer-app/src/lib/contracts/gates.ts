import type { EventType } from '$lib/domain/events/events';

export const GATE_STATUSES = ['pending', 'accepted', 'rejected'] as const;
export type GateStatus = (typeof GATE_STATUSES)[number];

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
