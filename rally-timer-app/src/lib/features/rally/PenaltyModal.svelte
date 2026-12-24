<script lang="ts">
	import { untrack } from 'svelte';
	import { Button, Modal, Select } from 'flowbite-svelte';

	import { eventApi } from '$lib/api/apiClient';
	import NumberField from '$lib/components/NumberField.svelte';
	import type { StageSummary } from '$lib/contracts/rally';
	import { SECOND_MS, secondsToMs } from '$lib/domain/common/duration';
	import type { StageFinisher } from '$lib/domain/rally/countedFinishes';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	/** Gives a driver a time penalty on a stage, or takes it away. */
	let {
		open = $bindable(),
		eventId,
		stages
	}: { open: boolean; eventId: number; stages: StageSummary[] } = $props();

	const api = $derived(eventApi(eventId));
	let stageId = $state<number | null>(null);
	let finishers = $state.raw<StageFinisher[]>([]);
	let finishEventId = $state<number | null>(null);
	const finisher = $derived(finishers.find((f) => f.finish_event_id === finishEventId));
	const currentSeconds = $derived((finisher?.penalty_ms ?? 0) / SECOND_MS);
	let seconds = $derived(Math.round(currentSeconds));

	const loading = new UserAction();
	const saving = new UserAction();

	// Starts over from the first stage every time the dialog opens.
	$effect(() => {
		if (!open) return;
		untrack(() => {
			stageId = stages.at(0)?.id ?? null;
			loadFinishers();
		});
	});

	function loadFinishers(): void {
		finishers = [];
		finishEventId = null;
		if (stageId === null) return;
		loading.run(async () => {
			let asked: number | null;
			let answer: StageFinisher[];
			// Reopening the dialog changes the stage, also while an answer is on its way.
			do {
				asked = stageId;
				answer = await api.get(`/api/stage/${asked}/finishers`);
			} while (asked !== stageId);
			finishers = answer;
			finishEventId = finishers.at(0)?.finish_event_id ?? null;
		});
	}

	async function save(): Promise<void> {
		const saved = await saving.run(
			() => api.patch(`/api/finish/${finishEventId}`, { penalty_ms: secondsToMs(seconds) }),
			t.saveFailed
		);
		if (saved) open = false;
	}

	const saveLabel = $derived(seconds === 0 ? t.removePenalty : t.applyPenalty);
</script>

<Modal title={t.penaltyModal} bind:open size="sm" autoclose={false}>
	<div class="space-y-4">
		<div>
			<label for="penalty-stage" class="field-label">{t.stageLabel}</label>
			<Select
				id="penalty-stage"
				placeholder=""
				bind:value={stageId}
				onchange={loadFinishers}
				disabled={loading.running}
			>
				{#each stages as stage (stage.id)}
					<option value={stage.id}>{stage.name}</option>
				{/each}
			</Select>
		</div>
		<div>
			<label for="penalty-driver" class="field-label">{t.driverHeader}</label>
			{#if finishers.length}
				<Select id="penalty-driver" placeholder="" bind:value={finishEventId}>
					{#each finishers as { finish_event_id, driver_name } (finish_event_id)}
						<option value={finish_event_id}>{driver_name}</option>
					{/each}
				</Select>
			{:else if !loading.running}
				<p class="hint">{t.noFinishers}</p>
			{/if}
		</div>
		<div>
			<NumberField id="penalty-seconds" label={t.penaltySeconds} bind:value={seconds} />
			{#if currentSeconds > 0}
				<p class="mt-1 text-xs text-amber-600 dark:text-amber-400">
					{t.currentPenalty(currentSeconds)}
				</p>
			{/if}
			{#if seconds === 0}<p class="hint mt-1 text-xs">{t.removePenaltyHint}</p>{/if}
		</div>
		<div class="modal-actions">
			<Button color="alternative" onclick={() => (open = false)}>{t.cancel}</Button>
			<Button onclick={save} disabled={saving.running || !finisher || seconds == null}>
				{saving.running ? t.applying : saveLabel}
			</Button>
		</div>
	</div>
</Modal>
