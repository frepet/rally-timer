export const EVENT_TYPES = ['rally', 'rallycross', 'training', 'relay'] as const;
export type EventType = (typeof EVENT_TYPES)[number];
/** Event types whose results can be submitted to championships. */
export type SubmittableEventType = Exclude<EventType, 'relay'>;

export type AppEvent = {
	id: number;
	type: EventType;
	name: string;
	created_at: number;
	is_locked: boolean;
};
