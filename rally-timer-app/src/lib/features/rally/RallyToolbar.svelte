<script lang="ts">
	import { Button } from 'flowbite-svelte';
	import { AwardOutline } from 'flowbite-svelte-icons';

	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import ResetButton from '$lib/components/ResetButton.svelte';
	import SubmitEventModal from '$lib/features/championships/SubmitEventModal.svelte';
	import ActiveDriversModal from '$lib/features/drivers/ActiveDriversModal.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { OpenModal } from '$lib/ui/openModal.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import FixDnfModal from './FixDnfModal.svelte';
	import PenaltyModal from './PenaltyModal.svelte';
	import type { RallyAdmin } from './rallyAdmin.svelte';

	/** What an admin can do to a rally as a whole. */
	let {
		rally,
		eventName,
		onsubmitted
	}: { rally: RallyAdmin; eventName: string; onsubmitted: () => void } = $props();

	const modal = new OpenModal<'drivers' | 'penalty' | 'fixDnf' | 'submit' | 'clear'>();

	let missingDnfsStatus = $state('');
	const missingDnfs = new UserAction();

	function addMissingDnfs(): void {
		if (!confirm(t.addMissingDnfsConfirm)) return;
		missingDnfsStatus = '';
		missingDnfs.run(async () => {
			const { startsAdded, dnfsAdded } = await rally.addMissingDnfs();
			missingDnfsStatus = t.addMissingDnfsDone(startsAdded, dnfsAdded);
		});
	}

	const clearing = new UserAction();
	async function clear(): Promise<void> {
		if (await clearing.run(() => rally.clear(), t.clearFailed)) modal.close();
	}
</script>

<section class="panel panel-body">
	<h2 class="panel-title mb-3">{t.currentRally}</h2>
	<div class="flex flex-wrap gap-2">
		<Button size="sm" color="alternative" onclick={() => (modal.name = 'drivers')}>
			{t.activeDriversButton}
		</Button>
		<Button size="sm" color="alternative" onclick={() => (modal.name = 'penalty')}>
			{t.penaltyButton}
		</Button>
		{#if rally.dnfs.length > 0}
			<Button size="sm" color="yellow" onclick={() => (modal.name = 'fixDnf')}>
				{t.fixDnfButtonRally} ({rally.dnfs.length})
			</Button>
		{/if}
		<Button size="sm" color="alternative" onclick={addMissingDnfs} disabled={missingDnfs.running}>
			{t.addMissingDnfsButton}
		</Button>
		<Button
			size="sm"
			color="alternative"
			onclick={() => (modal.name = 'submit')}
			disabled={!rally.canSubmit}
			title={t.eventSubmissionWarning}
		>
			<AwardOutline size="sm" class="mr-1" />
			{t.submitToChampionshipButton}
		</Button>
		<ResetButton onclick={() => (modal.name = 'clear')}>{t.clearRallyButton}</ResetButton>
	</div>
	{#if missingDnfsStatus}<p class="status-text">{missingDnfsStatus}</p>{/if}
</section>

<ActiveDriversModal
	bind:open={() => modal.name === 'drivers', modal.setOpen}
	drivers={rally.drivers}
/>
<PenaltyModal
	bind:open={() => modal.name === 'penalty', modal.setOpen}
	eventId={rally.eventId}
	stages={rally.stages ?? []}
/>
<FixDnfModal bind:open={() => modal.name === 'fixDnf', modal.setOpen} {rally} />
<SubmitEventModal
	bind:open={() => modal.name === 'submit', modal.setOpen}
	eventId={rally.eventId}
	{eventName}
	endpoint="/api/submit-rally"
	title={t.submitRallyModal}
	description={t.eventSubmissionWarning}
	doneText={t.rallySubmitted}
	{onsubmitted}
/>
<ConfirmModal
	bind:open={() => modal.name === 'clear', modal.setOpen}
	title={t.clearRallyModal}
	description={t.clearRallyDescription}
	warning={t.cannotBeUndone}
	confirmLabel={t.clearRallyButton}
	busyLabel={t.clearing}
	busy={clearing.running}
	onconfirm={clear}
/>
