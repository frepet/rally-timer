<script lang="ts">
	import { Button } from 'flowbite-svelte';
	import { PlayOutline, TrashBinOutline } from 'flowbite-svelte-icons';

	import DropdownMenu from '$lib/components/DropdownMenu.svelte';
	import EditableName from '$lib/components/EditableName.svelte';
	import MenuItem from '$lib/components/MenuItem.svelte';
	import type { StageSummary } from '$lib/contracts/rally';
	import ConnectedGate from '$lib/features/gates/ConnectedGate.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import type { RallyAdmin } from './rallyAdmin.svelte';
	import StageGatePicker from './StageGatePicker.svelte';
	import { stageStatusLabel } from './stageStatusLabel';

	/** One stage on the rally admin page. */
	let { rally, stage }: { rally: RallyAdmin; stage: StageSummary } = $props();

	const connectedGates = $derived(rally.gates.filter((gate) => gate.stage_id === stage.id));
	const pageUrl = (page: 'start' | 'events'): string => `/stages/${stage.id}/${page}`;

	let closedStatus = $state('');
	const change = new UserAction();

	function closeStage(): void {
		if (!confirm(t.closeStageConfirm)) return;
		change.run(async () => {
			const { dnfCount, gateMovedToStageId } = await rally.closeStage(stage.id);
			const next = rally.stages?.find(({ id }) => id === gateMovedToStageId);
			const moved = next ? t.gateMovedToStage(next.name) : '';
			closedStatus = t.stageClosedStatus(dnfCount, moved);
		});
	}

	function deleteStage(): void {
		if (confirm(t.deleteStageConfirm)) change.run(() => rally.deleteStage(stage.id));
	}
</script>

<div class="rounded-lg bg-surface-50 p-4 ring-1 ring-surface-200 dark:bg-white/3 dark:ring-white/8">
	<div class="mb-3 flex flex-wrap items-center gap-2">
		<EditableName
			name={stage.name}
			inputLabel={t.stageNameAriaLabel}
			editLabel={t.renameStageTitle}
			iconSize="sm"
			onsave={(name) => rally.renameStage(stage.id, name)}
		>
			<h3 class="display text-xl leading-none font-bold text-surface-900 dark:text-white">
				{stage.name}
			</h3>
		</EditableName>
		{#each connectedGates as gate (gate.id)}
			<ConnectedGate {gate} ondisconnected={() => rally.loadGates()} />
		{:else}
			{#if !stage.is_closed}<span class="hint text-xs">{t.noGateAssigned}</span>{/if}
		{/each}
		<div class="ml-auto flex items-center gap-1">
			{#if !stage.is_closed}<StageGatePicker {rally} stageId={stage.id} />{/if}
			<DropdownMenu>
				{#if connectedGates.length}
					<MenuItem href={pageUrl('start')} class="sm:hidden">
						<PlayOutline size="xs" />
						{t.startButton}
					</MenuItem>
				{/if}
				<MenuItem danger onclick={deleteStage}>
					<TrashBinOutline size="xs" />
					{t.delete}
				</MenuItem>
			</DropdownMenu>
		</div>
	</div>

	<div class="flex flex-wrap items-center gap-2">
		<!-- On phones the start page is in the menu instead. -->
		{#if connectedGates.length}
			<a
				href={pageUrl('start')}
				class="hidden items-center gap-1 rounded px-2 py-1 text-sm font-medium text-green-600 hover:bg-surface-100 sm:inline-flex dark:text-green-400 dark:hover:bg-white/10"
				title={t.openStartTitle}
			>
				<PlayOutline size="sm" />
				{t.startButton}
			</a>
		{:else if !stage.is_closed}
			<span class="hint hidden text-xs sm:inline">{t.selectGateFirst}</span>
		{/if}
		{#if stage.is_closed}
			<span class="chip">{stageStatusLabel('closed')}</span>
		{:else}
			<Button size="xs" onclick={closeStage} disabled={change.running}>{t.closeStageButton}</Button>
		{/if}
		<Button size="xs" color="alternative" href={pageUrl('events')}>
			{t.eventsButton} ({stage.event_count})
		</Button>
	</div>
	{#if closedStatus}<p class="status-text">{closedStatus}</p>{/if}
</div>
