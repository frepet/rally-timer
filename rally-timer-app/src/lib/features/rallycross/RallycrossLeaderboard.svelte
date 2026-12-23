<script lang="ts">
	import type { RxDisplay, RxLiveHeatDisplay } from '$lib/domain/rallycross/display';

	import HeatResultsPanel from './HeatResultsPanel.svelte';
	import LiveHeatPanel from './LiveHeatPanel.svelte';
	import OverallStandingsPanel from './OverallStandingsPanel.svelte';

	/** The results of a rallycross event, live or submitted. */
	let {
		display,
		live = null,
		showRatings = false
	}: {
		display: RxDisplay;
		/** The heat being driven. */
		live?: RxLiveHeatDisplay | null;
		showRatings?: boolean;
	} = $props();
</script>

<div class="space-y-6">
	{#if live}<LiveHeatPanel heat={live} />{/if}
	{#if display.standings.length}
		<OverallStandingsPanel standings={display.standings} {showRatings} />
	{/if}
	{#each display.heats as heat (heat.number)}
		<HeatResultsPanel {heat} {showRatings} />
	{/each}
</div>
