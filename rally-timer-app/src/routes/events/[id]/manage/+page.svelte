<script lang="ts">
	import { page } from '$app/state';

	import { api } from '$lib/api/apiClient';
	import type { EventResponse } from '$lib/contracts/events';
	import type { AppEvent } from '$lib/domain/events/events';
	import EventAdminHeader from '$lib/features/events/EventAdminHeader.svelte';
	import RallyManager from '$lib/features/rally/RallyManager.svelte';
	import RallycrossManager from '$lib/features/rallycross/RallycrossManager.svelte';
	import RelayManager from '$lib/features/relay/RelayManager.svelte';
	import TrainingManager from '$lib/features/training/TrainingManager.svelte';
	import { auth } from '$lib/stores/auth.svelte';
	import { errorMessage } from '$lib/ui/userAction.svelte';

	const eventId = $derived(Number(page.params.id));
	let event = $state.raw<AppEvent | null>(null);
	let error = $state('');

	async function load(): Promise<void> {
		const requestedId = eventId;
		try {
			const response = await api.get<EventResponse>(`/api/events/${requestedId}`);
			if (requestedId !== eventId) return;
			event = response.event;
			error = '';
		} catch (e) {
			if (requestedId === eventId) error = errorMessage(e);
		}
	}

	$effect(() => {
		event = null;
		error = '';
		load();
	});
</script>

<div class="page pb-0">
	{#if error}<p role="alert" class="alert-error">{error}</p>{/if}
	{#if event}<EventAdminHeader {event} onchanged={load} />{/if}
</div>
{#if event && auth.isAdmin && !event.is_locked}
	{#key event.id}
		{#if event.type === 'rally'}
			<RallyManager eventId={event.id} eventName={event.name} onsubmitted={load} />
		{:else if event.type === 'rallycross'}
			<RallycrossManager eventId={event.id} eventName={event.name} onsubmitted={load} />
		{:else if event.type === 'relay'}
			<RelayManager eventId={event.id} />
		{:else}
			<TrainingManager eventId={event.id} eventName={event.name} onsubmitted={load} />
		{/if}
	{/key}
{/if}
