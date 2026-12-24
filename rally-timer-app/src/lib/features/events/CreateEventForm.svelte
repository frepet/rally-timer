<script lang="ts">
	import { Button, Input, Select } from 'flowbite-svelte';
	import { goto } from '$app/navigation';

	import { api } from '$lib/api/apiClient';
	import { type AppEvent, EVENT_TYPES, type EventType } from '$lib/domain/events/events';
	import { t } from '$lib/stores/locale.svelte';
	import { eventTypeLabel } from '$lib/ui/eventType';
	import { UserAction } from '$lib/ui/userAction.svelte';

	let name = $state('');
	let type = $state<EventType>('rally');
	const creation = new UserAction();

	function create(e: SubmitEvent): void {
		e.preventDefault();
		creation.run(async () => {
			const event = await api.post<AppEvent>('/api/events', { name, type });
			await goto(`/events/${event.id}/manage`);
		});
	}
</script>

<form onsubmit={create} class="flex flex-wrap items-end gap-3">
	<div class="min-w-56 flex-1">
		<label for="event-name" class="field-label">{t.eventName}</label>
		<Input id="event-name" required bind:value={name} />
	</div>
	<div class="min-w-40">
		<label for="event-type" class="field-label">{t.eventType}</label>
		<Select id="event-type" placeholder="" bind:value={type}>
			{#each EVENT_TYPES as option (option)}
				<option value={option}>{eventTypeLabel(option)}</option>
			{/each}
		</Select>
	</div>
	<Button type="submit" disabled={creation.running}>{t.eventCreate}</Button>
</form>
