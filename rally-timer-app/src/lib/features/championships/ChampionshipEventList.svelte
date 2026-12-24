<script lang="ts">
	import { CloseOutline } from 'flowbite-svelte-icons';

	import { formatIsoDate } from '$lib/domain/common/dateTime';
	import type { ChampionshipEvent } from '$lib/domain/championships/championshipEvents';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	/** Links to the events of a championship. Admins can take an event out of it. */
	let {
		events,
		onremove
	}: { events: ChampionshipEvent[]; onremove: (eventId: string) => Promise<unknown> } = $props();

	const removal = new UserAction();

	function remove({ id, name }: ChampionshipEvent): void {
		if (confirm(t.removeRallyFromChampionshipConfirm(name))) removal.run(() => onremove(id));
	}
</script>

<ul class="flex flex-wrap gap-2">
	{#each events as event (event.id)}
		{@const training = event.event_type === 'training'}
		<li
			class="inline-flex overflow-hidden rounded-md text-xs font-semibold text-white shadow-sm {training
				? 'bg-green-600'
				: 'bg-primary-600'}"
		>
			<a href="/rallies/{event.id}" class="px-2.5 py-1 hover:bg-black/10">
				{event.name} ({formatIsoDate(event.submitted_at)})
				{#if training}· {t.navTraining}{/if}
			</a>
			{#if auth.isAdmin}
				<button
					type="button"
					title={t.delete}
					aria-label={t.delete}
					disabled={removal.running}
					onclick={() => remove(event)}
					class="border-l border-white/25 px-1.5 hover:bg-red-600"
				>
					<CloseOutline class="h-3 w-3" />
				</button>
			{/if}
		</li>
	{/each}
</ul>
