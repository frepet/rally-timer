import type { EventType } from '$lib/domain/events/events';
import { t } from '$lib/stores/locale.svelte';

/** The event type's name in the current language. */
export function eventTypeLabel(type: EventType): string {
	const labels: Record<EventType, string> = {
		rally: t.navRally,
		rallycross: t.navRallycross,
		training: t.navTraining,
		relay: t.navRelay
	};
	return labels[type];
}
