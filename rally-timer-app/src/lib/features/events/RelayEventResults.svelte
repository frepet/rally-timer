<script lang="ts">
	import { eventApi } from '$lib/api/apiClient';
	import { startLiveRefresh } from '$lib/api/liveRefresh';
	import type { RelayState } from '$lib/contracts/relay';
	import type { AppEvent } from '$lib/domain/events/events';
	import RelayResults from '$lib/features/relay/RelayResults.svelte';

	let { event }: { event: AppEvent } = $props();
	let relay = $state.raw<RelayState | null>(null);

	async function refresh(): Promise<void> {
		relay = await eventApi(event.id).get('/api/relay');
	}

	$effect(() => startLiveRefresh(refresh, event.id));
</script>

{#if relay}<RelayResults race={relay.race} requiredLaps={relay.required_laps} />{/if}
