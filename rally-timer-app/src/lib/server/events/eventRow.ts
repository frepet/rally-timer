import type { AppEvent } from '$lib/domain/events/events';

/** The event in a row of the `events` table. */
export function toEvent(row: AppEvent): AppEvent {
	return { ...row, created_at: Number(row.created_at) };
}
