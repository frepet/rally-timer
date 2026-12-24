<script lang="ts">
	import { latestAnswer } from '$lib/api/latestAnswer';
	import { startPolling } from '$lib/api/polling';
	import type { Gate } from '$lib/contracts/gates';
	import type { StageTimingEvent } from '$lib/contracts/rally';
	import ConnectedGate from '$lib/features/gates/ConnectedGate.svelte';
	import { fetchGates } from '$lib/features/gates/gateActions';
	import { fetchStageEvents } from '$lib/features/stage-events/stageEventActions';
	import StageEventRow from '$lib/features/stage-events/StageEventRow.svelte';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import type { PageData } from './$types';

	/** Every start and finish of a stage, to correct what the gate got wrong. */
	let { data }: { data: PageData } = $props();

	/** Null until loaded. */
	let events = $state.raw<StageTimingEvent[] | null>(null);
	let gates = $state.raw<Gate[] | null>(null);
	const loading = new UserAction();
	const stageGates = $derived(gates?.filter((gate) => gate.stage_id === data.stageId));

	const loadEvents = latestAnswer(
		() => fetchStageEvents(data.stageId),
		(answer) => (events = answer)
	);
	const loadGates = latestAnswer(fetchGates, (answer) => (gates = answer));

	$effect(() => {
		loading.run(loadEvents);
	});
	$effect(() => startPolling(loadGates));
</script>

<div class="page">
	<section class="panel panel-body">
		<h1 class="panel-title mb-4">{t.eventsForStage(data.stageName)}</h1>
		<div class="mb-4 flex flex-wrap gap-2">
			{#each stageGates as gate (gate.id)}
				<ConnectedGate {gate} ondisconnected={loadGates} />
			{:else}
				{#if stageGates}
					<p class="warning-text">{t.noGateAssignedWarning}</p>
				{/if}
			{/each}
		</div>
		<div class="overflow-x-auto">
			<table class="data-table">
				<thead>
					<tr>
						<th>{t.eventKindHeader}</th>
						<th>{t.timestampHeader}</th>
						<th>{t.epochHeader}</th>
						<th>{t.driverTagHeader}</th>
						<th>{t.rssiHeader}</th>
						{#if auth.isAdmin}<th class="text-right">{t.actions}</th>{/if}
					</tr>
				</thead>
				<tbody>
					{#each events as event (`${event.kind}:${event.id}`)}
						<StageEventRow {event} onchanged={loadEvents} />
					{:else}
						{#if events}
							<tr><td colspan={6} class="opacity-70">{t.noStageEvents}</td></tr>
						{/if}
					{/each}
				</tbody>
			</table>
		</div>
	</section>
</div>
