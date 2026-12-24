import type { EventType } from '$lib/domain/events/events';

/**
 * The event types with one row of settings per event, in a table named after the
 * type. Each has a `gate_id`, the gate that times the event.
 */
export const SETTINGS_TABLES = ['rallycross', 'training', 'relay'] as const satisfies EventType[];

export function hasSettingsTable(type: EventType): boolean {
	return SETTINGS_TABLES.some((table) => table === type);
}
