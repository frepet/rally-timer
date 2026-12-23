<script lang="ts">
	import type { StageData } from '$lib/domain/rally/display';
	import { defaultStage } from '$lib/domain/rally/stagePicker';
	import { t } from '$lib/stores/locale.svelte';

	import StagePicker from './StagePicker.svelte';
	import StageResultRow from './StageResultRow.svelte';
	import StageStartOrder from './StageStartOrder.svelte';

	/** One stage at a time: who is still to start, and the times so far. */
	let { stages }: { stages: StageData[] } = $props();

	// The first suggestion stays: the view must not jump when another stage goes live.
	let selected = $state<string | null>(null);
	$effect.pre(() => {
		selected ??= defaultStage(stages);
	});
	const stage = $derived(stages.find(({ name }) => name === selected));
</script>

<section class="panel overflow-hidden">
	<div class="panel-head">
		<h2 class="panel-title">{t.stageLeaderboard}</h2>
	</div>
	<div class="panel-section">
		{#if stages.length}
			<StagePicker {stages} active={selected} onselect={(name) => (selected = name)} />
		{:else}
			<span class="hint">{t.noStagesYet}</span>
		{/if}
	</div>

	{#if stage}
		{#if stage.id !== undefined && stage.status !== 'closed'}
			{#key stage.id}<StageStartOrder stageId={stage.id} rows={stage.rows} />{/key}
		{/if}
		{#if stage.rows.length}
			<div class="timing-list">
				{#each stage.rows as row (row.driver_uuid)}<StageResultRow {row} />{/each}
			</div>
		{:else}
			<div class="p-4 sm:p-6"><p class="empty">{t.noStageResultsYet}</p></div>
		{/if}
	{/if}
</section>
