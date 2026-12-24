<script lang="ts">
	import type { EventType } from '$lib/domain/events/events';
	import { eventTypeLabel } from '$lib/ui/eventType';

	/** The type of an event, in a colour of its own. */
	let { type, class: extraClass = '' }: { type: EventType; class?: string } = $props();

	const COLOR_CLASS: Record<EventType, string> = {
		rally: 'chip--primary',
		rallycross: 'chip--warn',
		training: 'chip--ok',
		relay: 'chip--relay'
	};
</script>

<span class="chip {COLOR_CLASS[type]} {extraClass}">{eventTypeLabel(type)}</span>
