<script lang="ts">
	import { startPolling } from '$lib/api/polling';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import AddStageForm from './AddStageForm.svelte';
	import { RallyAdmin } from './rallyAdmin.svelte';
	import RallyToolbar from './RallyToolbar.svelte';
	import StageCard from './StageCard.svelte';

	/** Remounted when the event changes, so `eventId` is fixed here. */
	let {
		eventId,
		eventName,
		onsubmitted
	}: { eventId: number; eventName: string; onsubmitted: () => void } = $props();

	// svelte-ignore state_referenced_locally
	const rally = new RallyAdmin(eventId);
	const loading = new UserAction();

	$effect(() => {
		loading.run(() => rally.drivers.load());
		return startPolling(rally.refresh);
	});
</script>

<div class="page">
	<RallyToolbar {rally} {eventName} {onsubmitted} />
	<section class="panel panel-body">
		<h2 class="panel-title mb-4">{t.stagesHeading}</h2>
		<div class="flex flex-col gap-3">
			{#each rally.stages as stage (stage.id)}
				<StageCard {rally} {stage} />
			{:else}
				{#if rally.stages}<p class="empty">{t.noStagesYet}</p>{/if}
			{/each}
		</div>
		<AddStageForm onadd={(name) => rally.addStage(name)} />
	</section>
</div>
