<script lang="ts">
	import { eventApi } from '$lib/api/apiClient';
	import { startLiveRefresh } from '$lib/api/liveRefresh';
	import type { RallyBundle } from '$lib/contracts/rally';
	import type { AppEvent } from '$lib/domain/events/events';
	import { buildLiveStages } from '$lib/domain/rally/liveStages';
	import { buildRallyRows } from '$lib/domain/rally/rallyRows';
	import RallyResults from '$lib/features/rally/RallyResults.svelte';

	let { event }: { event: AppEvent } = $props();

	let bundle = $state.raw<RallyBundle | null>(null);
	const stages = $derived(
		bundle
			? buildLiveStages(bundle.drivers, bundle.stages, bundle.start_events, bundle.finish_events)
			: []
	);

	async function refresh(): Promise<void> {
		bundle = await eventApi(event.id).get('/api/bundle');
	}

	$effect(() => startLiveRefresh(refresh, event.id));
</script>

{#if bundle}<RallyResults display={{ rows: buildRallyRows(stages), stages }} />{/if}
