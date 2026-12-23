<script lang="ts">
	import { eventApi } from '$lib/api/apiClient';
	import { startLiveRefresh } from '$lib/api/liveRefresh';
	import type { RelayState } from '$lib/contracts/relay';
	import RelayResults from '$lib/features/relay/RelayResults.svelte';

	let { eventId }: { eventId: number } = $props();
	let relay = $state.raw<RelayState | null>(null);

	async function refresh(): Promise<void> {
		relay = await eventApi(eventId).get('/api/relay');
	}

	$effect(() => startLiveRefresh(refresh, eventId));
</script>

{#if relay}<RelayResults race={relay.race} requiredLaps={relay.required_laps} />{/if}
