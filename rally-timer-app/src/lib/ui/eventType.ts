import type { EventType } from '$lib/domain/events/events';
import { t } from '$lib/stores/locale.svelte';

const CHIP_CLASS: Record<EventType, string> = {
	rally: 'chip--primary',
	rallycross: 'chip--warn',
	training: 'chip--ok',
	relay: 'chip--relay'
};

export function eventTypeChipClass(type: EventType): string {
	return CHIP_CLASS[type];
}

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
