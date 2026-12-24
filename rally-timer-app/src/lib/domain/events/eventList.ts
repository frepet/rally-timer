import type { AppEvent } from './events';

/** Newest first. */
export function sortEvents<T extends { id: number; created_at: number }>(events: T[]): T[] {
	return [...events].sort((a, b) => b.created_at - a.created_at || b.id - a.id);
}

export function filterEvents<T extends { name: string }>(events: T[], query: string): T[] {
	const normalized = query.trim().toLocaleLowerCase();
	if (!normalized) return events;
	return events.filter((event) => event.name.toLocaleLowerCase().includes(normalized));
}

/** The event the start page shows: the pinned one, otherwise the newest. */
export function selectHomepageEvent(events: AppEvent[], pinnedId: number | null): AppEvent | null {
	return events.find((event) => event.id === pinnedId) ?? sortEvents(events)[0] ?? null;
}
