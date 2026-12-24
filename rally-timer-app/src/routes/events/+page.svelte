<script lang="ts">
	import { api } from '$lib/api/apiClient';
	import type { EventListResponse } from '$lib/contracts/events';
	import { sortEvents } from '$lib/domain/events/eventList';
	import type { AppEvent } from '$lib/domain/events/events';
	import CreateEventForm from '$lib/features/events/CreateEventForm.svelte';
	import EventList from '$lib/features/events/EventList.svelte';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	/** Null until loaded. */
	let events = $state.raw<AppEvent[] | null>(null);
	const loading = new UserAction();

	$effect(() => {
		loading.run(async () => {
			events = sortEvents((await api.get<EventListResponse>('/api/events')).events);
		});
	});
</script>

<div class="page page--narrow">
	<h1 class="page-title">{t.navEvents}</h1>
	{#if auth.isAdmin}
		<section class="panel panel-body"><CreateEventForm /></section>
	{/if}
	{#if events}
		<section class="panel overflow-hidden"><EventList {events} /></section>
	{/if}
</div>
