<script lang="ts">
	import { NO_VALUE, SECOND_MS } from '$lib/domain/common/duration';
	import HeatPassTable from '$lib/features/rallycross/HeatPassTable.svelte';
	import { preciseClock } from '$lib/ui/localDate';
	import { t } from '$lib/stores/locale.svelte';

	import type { PageData } from './$types';

	/** Every gate pass of a heat, to see why a lap was counted or not. */
	let { data }: { data: PageData } = $props();
	const heat = $derived(data.heat);
	const startedAt = $derived(heat.started_at);
</script>

<div class="page page--narrow">
	<div class="flex items-center gap-4">
		<a href="/events/{heat.event_id}/manage" class="link text-sm">{t.rxEventsBack}</a>
		<h1 class="page-title">{t.rxEventsPageTitle(heat.number)}</h1>
	</div>

	<section class="panel panel-body hint flex flex-wrap gap-6">
		<span>{t.rxRequiredLaps(heat.required_laps)}</span>
		<span>{t.gateCooldownLabel}: {data.cooldown_ms / SECOND_MS}</span>
		<span>{t.rxHeatStarted(startedAt === null ? NO_VALUE : preciseClock(startedAt))}</span>
		{#if heat.closed_at !== null}<span>→ {preciseClock(heat.closed_at)}</span>{/if}
	</section>

	{#if !data.gate_configured}
		<p class="empty">{t.rxNoGateConfigured}</p>
	{:else if startedAt === null}
		<p class="empty">{t.rxHeatNeverStarted}</p>
	{:else}
		{#each data.drivers as driver (driver.driver_id)}
			<HeatPassTable {driver} {startedAt} />
		{/each}
	{/if}
</div>
