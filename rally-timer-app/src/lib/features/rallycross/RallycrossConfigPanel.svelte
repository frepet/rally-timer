<script lang="ts">
	import { Badge, Button } from 'flowbite-svelte';
	import { AwardOutline } from 'flowbite-svelte-icons';

	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import ResetButton from '$lib/components/ResetButton.svelte';
	import SavedNumberField from '$lib/components/SavedNumberField.svelte';
	import type { RallycrossState } from '$lib/contracts/rallycross';
	import { SECOND_MS, secondsToMs } from '$lib/domain/common/duration';
	import SubmitEventModal from '$lib/features/championships/SubmitEventModal.svelte';
	import ActiveDriversModal from '$lib/features/drivers/ActiveDriversModal.svelte';
	import EventGateSelect from '$lib/features/gates/EventGateSelect.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { OpenModal } from '$lib/ui/openModal.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import type { RallycrossAdmin } from './rallycrossAdmin.svelte';

	/** The settings of a rallycross event, and what an admin can do to it as a whole. */
	let {
		rallycross,
		config,
		eventName,
		onsubmitted
	}: {
		rallycross: RallycrossAdmin;
		config: RallycrossState;
		eventName: string;
		onsubmitted: () => void;
	} = $props();

	const modal = new OpenModal<'drivers' | 'submit' | 'clear'>();

	const clearing = new UserAction();
	async function clear(): Promise<void> {
		if (await clearing.run(() => rallycross.clear(), t.clearFailed)) modal.close();
	}
</script>

<section class="panel panel-body">
	<div class="mb-3 flex items-baseline justify-between gap-2">
		<h2 class="panel-title">{t.rxHeading}</h2>
		{#if config.active_heat}
			<Badge color="green">{t.rxStatusHeatInProgress(config.active_heat.number)}</Badge>
		{:else if config.heats.length}
			<Badge color="gray">{t.rxStatusHeatsRun(config.heats.length)}</Badge>
		{:else}
			<Badge color="gray">{t.rxStatusNotStarted}</Badge>
		{/if}
	</div>

	<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
		<EventGateSelect
			id="rallycross-gate"
			label={t.finishGate}
			eventId={rallycross.eventId}
			gates={rallycross.gates}
			gateId={config.gate_id}
			emptyLabel={t.chooseGate}
			onpick={(gate_id) => rallycross.updateConfig({ gate_id })}
		/>
		<SavedNumberField
			id="rallycross-cooldown"
			label={t.gateCooldownLabel}
			value={config.cooldown_ms / SECOND_MS}
			step={0.1}
			onsave={(seconds) => rallycross.updateConfig({ cooldown_ms: secondsToMs(seconds) })}
		/>
		<SavedNumberField
			id="rallycross-max-per-heat"
			label={t.rxMaxPerHeat}
			value={config.max_per_heat}
			min={1}
			onsave={(max_per_heat) => rallycross.updateConfig({ max_per_heat })}
		/>
		<SavedNumberField
			id="rallycross-laps"
			label={t.lapsColumn}
			value={config.required_laps}
			min={1}
			onsave={(required_laps) => rallycross.updateConfig({ required_laps })}
		/>
	</div>

	<div class="panel-actions">
		<Button color="alternative" onclick={() => (modal.name = 'drivers')}>
			{t.activeDriversButton}
		</Button>
		{#if rallycross.leaderboard.length}
			<Button
				color="alternative"
				onclick={() => (modal.name = 'submit')}
				disabled={!rallycross.canSubmit}
				title={t.eventSubmissionWarning}
			>
				<AwardOutline size="sm" class="mr-1" />
				{t.submitToChampionshipButton}
			</Button>
		{/if}
		{#if !config.gate_id}<span class="hint text-xs">{t.rxAssignGateFirst}</span>{/if}
		{#if config.heats.length}
			<ResetButton class="ml-auto" onclick={() => (modal.name = 'clear')}>
				{t.rxClearHeading}
			</ResetButton>
		{/if}
	</div>
</section>

<ActiveDriversModal
	bind:open={() => modal.name === 'drivers', modal.setOpen}
	drivers={rallycross.drivers}
	onchanged={rallycross.refresh}
/>
<SubmitEventModal
	bind:open={() => modal.name === 'submit', modal.setOpen}
	eventId={rallycross.eventId}
	{eventName}
	endpoint="/api/rallycross/submit"
	title={t.rxSubmitModal}
	description={t.eventSubmissionWarning}
	doneText={t.rxSubmitted}
	{onsubmitted}
/>
<ConfirmModal
	bind:open={() => modal.name === 'clear', modal.setOpen}
	title={t.rxClearHeading}
	description={t.rxClearDescription}
	confirmLabel={t.clearAction}
	busyLabel={t.clearing}
	busy={clearing.running}
	onconfirm={clear}
/>
