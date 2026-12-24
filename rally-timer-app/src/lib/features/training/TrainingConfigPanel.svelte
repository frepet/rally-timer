<script lang="ts">
	import { Badge, Button } from 'flowbite-svelte';

	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import ResetButton from '$lib/components/ResetButton.svelte';
	import type { TrainingState } from '$lib/contracts/training';
	import SubmitEventModal from '$lib/features/championships/SubmitEventModal.svelte';
	import EventGateSelect from '$lib/features/gates/EventGateSelect.svelte';
	import GateCooldownField from '$lib/features/gates/GateCooldownField.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { localDateTime } from '$lib/ui/localDate';
	import { OpenModal } from '$lib/ui/openModal.svelte';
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

	const modal = new OpenModal<'submit' | 'restart'>();
	const disconnecting = new UserAction();
	const restarting = new UserAction();

	async function restart(): Promise<void> {
		if (await restarting.run(() => training.restart(), t.trainingClearFailed)) modal.close();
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
			onpick={(choice) => training.updateConfig(choice)}
		/>
		<GateCooldownField
			id="training-cooldown"
			cooldownMs={config.cooldown_ms}
			onsave={(cooldown_ms) => training.updateConfig({ cooldown_ms })}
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
			<ResetButton class="ml-auto" onclick={() => (modal.name = 'restart')}>
				{t.trainingClearButton}
			</ResetButton>
		{:else}
			<Button
				size="sm"
				onclick={() => (modal.name = 'submit')}
				disabled={!training.canSubmit}
				title={t.trainingSubmitDescription}
			>
				{t.trainingSubmitButton}
			</Button>
			<span class="hint">{t.trainingNoGate}</span>
		{/if}
	</div>
</section>

<ConfirmModal
	bind:open={() => modal.name === 'restart', modal.setOpen}
	title={t.trainingClearHeading}
	description={t.trainingClearDescription}
	confirmLabel={t.trainingNewSessionConfirm}
	busyLabel={t.clearing}
	busy={restarting.running}
	onconfirm={restart}
/>
<SubmitEventModal
	bind:open={() => modal.name === 'submit', modal.setOpen}
	eventId={training.eventId}
	{eventName}
	endpoint="/api/submit-training"
	title={t.trainingSubmitModal}
	description={t.trainingSubmitDescription}
	doneText={t.trainingSubmitted}
	{onsubmitted}
/>
