<script lang="ts">
	import { CheckOutline } from 'flowbite-svelte-icons';

	import type { AppEvent } from '$lib/domain/events/events';
	import { t } from '$lib/stores/locale.svelte';
	import { eventTypeChipClass, eventTypeLabel } from '$lib/ui/eventType';
	import { localDate } from '$lib/ui/localDate';

	/** One choice in the event menu. */
	let {
		id,
		event,
		automaticLabel,
		selected,
		highlighted,
		onhover,
		onclick
	}: {
		id: string;
		/** Null for the choice of no event in particular, called `automaticLabel`. */
		event: AppEvent | null;
		automaticLabel: string;
		selected: boolean;
		highlighted: boolean;
		onhover: () => void;
		onclick: () => void;
	} = $props();
</script>

<li {id} role="option" aria-selected={selected}>
	<button
		type="button"
		class="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left {highlighted
			? 'bg-surface-100 dark:bg-white/8'
			: ''}"
		onpointerenter={onhover}
		{onclick}
	>
		<span class="min-w-0 flex-1">
			<span class="block truncate font-semibold text-surface-900 dark:text-white">
				{event?.name ?? automaticLabel}
			</span>
			<span class="mt-1 flex items-center gap-2 text-xs text-surface-400">
				{#if event}
					<span class="chip {eventTypeChipClass(event.type)}">{eventTypeLabel(event.type)}</span>
					<span class="num">{localDate(event.created_at)}</span>
				{:else}
					{t.eventHomepage}
				{/if}
			</span>
		</span>
		{#if selected}
			<CheckOutline class="h-4 w-4 shrink-0 text-primary-600 dark:text-primary-500" />
		{/if}
	</button>
</li>
