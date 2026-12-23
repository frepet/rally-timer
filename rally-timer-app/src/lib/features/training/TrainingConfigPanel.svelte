<script lang="ts">
	import { Badge, Button } from 'flowbite-svelte';

	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import ResetButton from '$lib/components/ResetButton.svelte';
	import SavedNumberField from '$lib/components/SavedNumberField.svelte';
	import type { TrainingState } from '$lib/contracts/training';
	import { SECOND_MS, secondsToMs } from '$lib/domain/common/duration';
	import SubmitEventModal from '$lib/features/championships/SubmitEventModal.svelte';
	import EventGateSelect from '$lib/features/gates/EventGateSelect.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { localDateTime } from '$lib/ui/localDate';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import type { TrainingAdmin } from './trainingAdmin.svelte';

	/** The settings of a training event, and what an admin can do to it as a whole. */
	let {
		training,
		config,
		eventName,
		onsubmitted
	}: {
		training: TrainingAdmin;
		config: TrainingState;
		eventName: string;
		onsubmitted: () => void;
	} = $props();

	let submitModalOpen = $state(false);
	let restartModalOpen = $state(false);
	const disconnecting = new UserAction();
	const restarting = new UserAction();

	async function restart(): Promise<void> {
		if (await restarting.run(() => training.restart(), t.trainingClearFailed))
			restartModalOpen = false;
	}
</script>

<section class="panel panel-body">
	<div class="mb-3 flex items-baseline justify-between gap-2">
		<h2 class="panel-title">{t.trainingHeading}</h2>
		{#if config.started_at !== null}
			<Badge color="green">{t.trainingSessionStarted(localDateTime(config.started_at))}</Badge>
		{/if}
	</div>

	<div class="grid grid-cols-2 items-end gap-3 sm:grid-cols-3">
		<EventGateSelect
			id="training-gate"
			label={t.gateLabel}
			eventId={training.eventId}
			gates={training.gates}
			gateId={config.gate_id}
			emptyLabel={t.trainingNoGateOption}
			onpick={(gate_id) => training.updateConfig({ gate_id })}
		/>
		<SavedNumberField
			id="training-cooldown"
			label={t.gateCooldownLabel}
			value={config.cooldown_ms / SECOND_MS}
			step={0.1}
			onsave={(seconds) => training.updateConfig({ cooldown_ms: secondsToMs(seconds) })}
		/>
	</div>

	<!-- The gate must be disconnected before the training can be submitted. -->
	<div class="panel-actions">
		{#if config.gate_id}
			<Button
				color="alternative"
				size="sm"
				onclick={() => disconnecting.run(() => training.updateConfig({ gate_id: null }))}
				disabled={disconnecting.running}
			>
				{t.trainingUnassignGate}
			</Button>
			<ResetButton class="ml-auto" onclick={() => (restartModalOpen = true)}>
				{t.trainingClearButton}
			</ResetButton>
		{:else}
			<Button
				size="sm"
				onclick={() => (submitModalOpen = true)}
				disabled={!config.drivers.some((driver) => driver.lap_count > 0)}
				title={t.trainingSubmitDescription}
			>
				{t.trainingSubmitButton}
			</Button>
			<span class="hint">{t.trainingNoGate}</span>
		{/if}
	</div>
</section>

<ConfirmModal
	bind:open={restartModalOpen}
	title={t.trainingClearHeading}
	description={t.trainingClearDescription}
	confirmLabel={t.trainingNewSessionConfirm}
	busyLabel={t.clearing}
	busy={restarting.running}
	onconfirm={restart}
/>
<SubmitEventModal
	bind:open={submitModalOpen}
	eventId={training.eventId}
	{eventName}
	endpoint="/api/submit-training"
	title={t.trainingSubmitModal}
	description={t.trainingSubmitDescription}
	doneText={t.trainingSubmitted}
	{onsubmitted}
/>
