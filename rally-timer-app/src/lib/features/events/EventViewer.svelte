<script lang="ts">
	import { Button } from 'flowbite-svelte';
	import { goto } from '$app/navigation';

	import { api } from '$lib/api/apiClient';
	import { latestAnswer } from '$lib/api/latestAnswer';
	import { startLiveRefresh } from '$lib/api/liveRefresh';
	import type { EventListResponse } from '$lib/contracts/events';
	import type { SettingsResponse } from '$lib/contracts/site';
	import { selectHomepageEvent, sortEvents } from '$lib/domain/events/eventList';
	import type { AppEvent } from '$lib/domain/events/events';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import EventCombobox from './EventCombobox.svelte';
	import EventResults from './EventResults.svelte';

	/** An event's results, with a menu to pick another event. */
	let {
		eventId = null
	}: {
		/** Without it the homepage event is shown. */
		eventId?: number | null;
	} = $props();

	/** Null until loaded. */
	let events = $state.raw<AppEvent[] | null>(null);
	let pinnedId = $state<number | null>(null);
	let loadFailed = $state(false);
	const pinning = new UserAction();

	const event = $derived(
		eventId === null
			? selectHomepageEvent(events ?? [], pinnedId)
			: events?.find(({ id }) => id === eventId)
	);

	const load = latestAnswer(
		() =>
			Promise.all([
				api.get<EventListResponse>('/api/events'),
				api.get<SettingsResponse>('/api/settings')
			]),
		([list, settings]) => {
			events = sortEvents(list.events);
			pinnedId = settings.pinned_event_id;
			loadFailed = false;
		}
	);

	async function refresh(): Promise<void> {
		try {
			await load();
		} catch (e) {
			loadFailed = true;
			throw e;
		}
	}

	function pin(id: number | null): void {
		pinning.run(async () => {
			await api.patch('/api/settings', { pinned_event_id: id });
			await refresh();
		}, t.saveFailed);
	}

	$effect(() => startLiveRefresh(refresh));
</script>

<div class="page pb-0">
	{#if loadFailed}<p role="alert" class="alert-error">{t.eventLoadFailed}</p>{/if}
	{#if events && event}
		<EventCombobox
			id="view-event"
			{events}
			selectedId={event.id}
			prominent
			onselect={(id) => goto(`/events/${id}`)}
		/>
	{:else if events}
		<div class="empty">
			<p>{eventId === null ? t.eventEmpty : t.eventLoadFailed}</p>
			<a class="link mt-2 inline-block" href="/events">{t.navEvents}</a>
		</div>
	{/if}
</div>
{#if events && event}
	{#key event.id}<EventResults {event} />{/key}
	{#if auth.isAdmin}
		<div class="page pt-0">
			<section
				class="flex flex-wrap items-end justify-end gap-3 border-t border-surface-200 pt-6 dark:border-white/8"
			>
				<div class="w-full sm:w-72">
					<p class="field-label">{t.eventHomepage}</p>
					<EventCombobox
						id="homepage-event"
						{events}
						selectedId={pinnedId}
						automaticLabel={t.eventAuto}
						disabled={pinning.running}
						onselect={pin}
					/>
				</div>
				<Button color="alternative" size="sm" href="/events/{event.id}/manage">
					{t.eventManage}
				</Button>
			</section>
		</div>
	{/if}
{/if}
