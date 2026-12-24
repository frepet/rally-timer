<script lang="ts">
	import { Button } from 'flowbite-svelte';

	import EventTypeChip from '$lib/components/EventTypeChip.svelte';
	import type { AppEvent } from '$lib/domain/events/events';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';

	let { events }: { events: AppEvent[] } = $props();
</script>

<ul class="divide-y divide-surface-100 dark:divide-white/6">
	{#each events as event (event.id)}
		<li
			class="group flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-surface-50 sm:px-6 dark:hover:bg-white/3"
		>
			<a href="/events/{event.id}" class="flex min-w-0 flex-1 items-center gap-3">
				<EventTypeChip type={event.type} class="w-24 justify-center" />
				<span
					class="truncate text-lg font-semibold text-surface-900 group-hover:text-primary-600 dark:text-white dark:group-hover:text-primary-500"
				>
					{event.name}
				</span>
			</a>
			{#if auth.isAdmin}
				<Button color="alternative" size="xs" href="/events/{event.id}/manage">
					{t.eventManage}
				</Button>
			{/if}
		</li>
	{:else}
		<li class="p-4 sm:p-6"><p class="empty">{t.eventEmpty}</p></li>
	{/each}
</ul>
