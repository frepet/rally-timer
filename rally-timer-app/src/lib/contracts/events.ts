import type { AppEvent } from '$lib/domain/events/events';

/** `GET /api/events` */
export type EventListResponse = { events: AppEvent[] };

/** `GET /api/events/[id]` */
export type EventResponse = { event: AppEvent; participants: number[] };

/** Any known driver, seen from one event; `active` when they take part in it. */
export type EventDriver = {
	id: number;
	name: string;
	tag: string;
	class_id: number;
	class_name: string;
	active: boolean;
};

/** `GET /api/events/[id]/participants` */
export type EventDriversResponse = { drivers: EventDriver[] };

/** `GET /api/settings` */
export type SettingsResponse = { pinned_event_id: number | null };
