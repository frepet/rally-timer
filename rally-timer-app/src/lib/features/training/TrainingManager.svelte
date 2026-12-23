<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import { Badge, Button, Input, Modal, Select } from 'flowbite-svelte';
	import { RefreshOutline } from 'flowbite-svelte-icons';

	import { eventApiUrl } from '$lib/api/eventUrl';
	import { kcFetch as authenticatedFetch } from '$lib/api/kcFetch';
	import { startLiveRefresh } from '$lib/api/liveRefresh';
	import { closeAudio, playBeep } from '$lib/audio/beep';
	import { gateChoices } from '$lib/domain/gates/gateChoices';
	import type { TrainingDriverResult } from '$lib/domain/training/training';
	import GateMoveDialog, { type GateMoveRequest } from '$lib/features/gates/GateMoveDialog.svelte';
	import GateOptions from '$lib/features/gates/GateOptions.svelte';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';

	import TrainingResults from './TrainingResults.svelte';

	let { eventId, onsubmitted }: { eventId: number; onsubmitted: () => void } = $props();
	function kcFetch(url: string, init?: RequestInit): Promise<Response> {
		return authenticatedFetch(eventApiUrl(url, eventId), init);
	}

	type Gate = {
		id: string;
		name: string | null;
		last_seen: number;
		stage_id: number | null;
		assigned_event_id?: number | null;
		assigned_event_name?: string | null;
		stage_name?: string | null;
	};
	type TrainingState = {
		gate_id: string | null;
		gate_name: string | null;
		cooldown_ms: number;
		started_at: number | null;
		drivers: TrainingDriverResult[];
	};
	type Championship = { id: string; name: string };

	let tr = $state<TrainingState>({
		gate_id: null,
		gate_name: null,
		cooldown_ms: 10000,
		started_at: null,
		drivers: []
	});
	let gates = $state<Gate[]>([]);

	let cooldownSecondsInput = $state(10);
	let selectedGateId = $state('');
	let savingGate = $state(false);
	let clearing = $state(false);
	let clearModalOpen = $state(false);
	let submitModalOpen = $state(false);
	let championships = $state<Championship[]>([]);
	let selectedChampIds = new SvelteSet<string>();
	let submitting = $state(false);
	let submitSuccess = $state<string | null>(null);

	const gateOptions = $derived(gateChoices(gates, eventId));
	let moveRequest = $state<GateMoveRequest | null>(null);
	/** Assigns the picked gate, first asking to move it if another event holds it. */
	function pickGate() {
		const held = gateOptions.held.find((h) => h.gate.id === selectedGateId);
		if (!held) return saveGate();
		moveRequest = {
			...held,
			onmoved: saveGate,
			oncancel: () => (selectedGateId = tr.gate_id ?? '')
		};
	}

	type DriverSnapshot = { last_pass_ms: number | null; lap_count: number };
	let prevDriverState = new Map<number, DriverSnapshot>();

	async function loadState(syncForm = false) {
		const res = await kcFetch('/api/training');
		if (!res.ok) return;
		const newState = (await res.json()) as TrainingState;

		for (const driver of newState.drivers) {
			const prev = prevDriverState.get(driver.driver_id);
			if (prev && driver.last_pass_ms !== null && driver.last_pass_ms !== prev.last_pass_ms) {
				if (driver.lap_count > prev.lap_count) {
					playBeep(880, 0.3, 0.5);
				} else {
					playBeep(440, 0.2, 0.35);
				}
			}
		}
		prevDriverState = new Map(
			newState.drivers.map((d) => [
				d.driver_id,
				{ last_pass_ms: d.last_pass_ms, lap_count: d.lap_count }
			])
		);

		tr = newState;
		if (syncForm) {
			cooldownSecondsInput = Math.round(tr.cooldown_ms / 1000);
			selectedGateId = tr.gate_id ?? '';
		}
	}

	async function loadGates() {
		const res = await kcFetch('/api/gate');
		if (!res.ok) return;
		gates = await res.json();
	}

	async function saveGate() {
		savingGate = true;
		try {
			const gate_id = selectedGateId || null;
			const res = await kcFetch('/api/training', {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ gate_id })
			});
			if (!res.ok) throw new Error(await res.text());
			await Promise.all([loadState(true), loadGates()]);
		} catch (e) {
			alert(t.trainingSaveFailed + (e as Error).message);
			selectedGateId = tr.gate_id ?? '';
		} finally {
			savingGate = false;
		}
	}

	async function unassignGate() {
		selectedGateId = '';
		await saveGate();
	}

	async function saveCooldown() {
		try {
			const cooldown_ms = Math.max(0, Math.round(cooldownSecondsInput * 1000));
			const res = await kcFetch('/api/training', {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ cooldown_ms })
			});
			if (!res.ok) throw new Error(await res.text());
			await loadState(true);
		} catch (e) {
			alert(t.trainingSaveFailed + (e as Error).message);
		}
	}

	async function clearSession() {
		clearing = true;
		try {
			const res = await kcFetch('/api/training', { method: 'DELETE' });
			if (!res.ok) throw new Error(await res.text());
			clearModalOpen = false;
			await loadState(true);
		} catch (e) {
			alert(t.trainingClearFailed + (e as Error).message);
		} finally {
			clearing = false;
		}
	}

	async function deleteLap(gateEventId: number) {
		if (!confirm(t.trainingDeleteLapConfirm)) return;
		try {
			const res = await kcFetch(`/api/training/event/${gateEventId}`, { method: 'DELETE' });
			if (!res.ok) throw new Error(await res.text());
			await loadState();
		} catch (e) {
			alert(t.trainingDeleteLapFailed + (e as Error).message);
		}
	}

	async function openSubmitModal() {
		const res = await authenticatedFetch('/api/championship');
		if (!res.ok) {
			alert(t.trainingSubmitFailed + (await res.text()));
			return;
		}
		championships = await res.json();
		selectedChampIds.clear();
		submitSuccess = null;
		submitModalOpen = true;
	}

	function toggleChampionship(id: string) {
		if (selectedChampIds.has(id)) selectedChampIds.delete(id);
		else selectedChampIds.add(id);
	}

	async function submitTraining() {
		if (selectedChampIds.size === 0) return;
		submitting = true;
		try {
			const res = await kcFetch('/api/submit-training', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ championship_ids: [...selectedChampIds] })
			});
			if (!res.ok) throw new Error(await res.text());
			const { id } = (await res.json()) as { id: string };
			submitSuccess = id;
			onsubmitted();
		} catch (e) {
			alert(t.trainingSubmitFailed + (e as Error).message);
		} finally {
			submitting = false;
		}
	}

	function formatStarted(ms: number | null): string {
		if (ms === null) return '—';
		return new Date(ms).toLocaleString();
	}

	$effect(() => {
		loadState(true);
		loadGates();
		const stopLive = startLiveRefresh(() => loadState(), 10000, eventId);
		return () => {
			stopLive();
			closeAudio();
		};
	});
</script>

<div class="page">
	<!-- Config card -->
	<section class="panel panel-body">
		<div class="mb-3 flex items-baseline justify-between gap-2">
			<p class="panel-title">
				{t.trainingHeading}
			</p>
			{#if tr.started_at !== null}
				<Badge color="green">{t.trainingSessionStarted(formatStarted(tr.started_at))}</Badge>
			{/if}
		</div>

		{#if auth.isAdmin}
			<div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
				<div>
					<label for="trainingGate" class="field-label">{t.trainingGateLabel}</label>
					<div class="flex items-center gap-2">
						<div class="min-w-0 flex-1">
							<Select
								id="trainingGate"
								bind:value={selectedGateId}
								onchange={pickGate}
								disabled={savingGate}
							>
								<option value="">{t.trainingNoGateOption}</option>
								<GateOptions free={gateOptions.free} held={gateOptions.held} />
							</Select>
						</div>
						{#if tr.gate_id}
							<Button color="alternative" size="sm" onclick={unassignGate} disabled={savingGate}
								>{t.trainingUnassignGate}</Button
							>
						{/if}
					</div>
				</div>
				<div>
					<label for="trainingCooldown" class="field-label">{t.trainingCooldownLabel}</label>
					<Input
						id="trainingCooldown"
						type="number"
						min="0"
						step="0.1"
						bind:value={cooldownSecondsInput}
						onchange={saveCooldown}
					/>
				</div>
			</div>

			{#if tr.started_at !== null}
				<div
					class="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-200 pt-4 dark:border-gray-700"
				>
					{#if !tr.gate_id}
						<Button
							size="sm"
							onclick={openSubmitModal}
							disabled={!tr.drivers.some((driver) => driver.lap_count > 0)}
							title={t.trainingSubmitDescription}>{t.trainingSubmitButton}</Button
						>
					{/if}
					{#if tr.gate_id}
						<button
							type="button"
							class="ml-auto inline-flex items-center gap-1 rounded px-2 py-1 text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
							onclick={() => (clearModalOpen = true)}
						>
							<RefreshOutline size="sm" />
							{t.trainingClearButton}
						</button>
					{/if}
				</div>
			{/if}
		{:else if tr.gate_name}
			<p class="text-sm text-surface-500 dark:text-surface-400">
				{t.trainingGateLabel}: {tr.gate_name} · {t.trainingCooldownLabel.replace(' (s)', '')}: {Math.round(
					tr.cooldown_ms / 1000
				)}s
			</p>
		{/if}

		{#if !tr.gate_id}
			<p class="mt-3 text-sm text-surface-500 dark:text-surface-400">{t.trainingNoGate}</p>
		{/if}
	</section>

	<TrainingResults drivers={tr.drivers} onDeleteLap={deleteLap} />
</div>

<!-- Clear modal -->
<Modal title={t.trainingClearHeading} bind:open={clearModalOpen} size="sm" autoclose={false}>
	<div class="space-y-4">
		<p class="text-gray-700 dark:text-gray-300">{t.trainingClearDescription}</p>
		<div class="flex justify-end gap-2 border-t pt-3">
			<Button color="alternative" onclick={() => (clearModalOpen = false)}>{t.cancel}</Button>
			<Button color="red" onclick={clearSession} disabled={clearing}>
				{clearing ? t.clearing : t.trainingNewSessionConfirm}
			</Button>
		</div>
	</div>
</Modal>

<Modal title={t.trainingSubmitModal} bind:open={submitModalOpen} size="md" autoclose={false}>
	{#if submitSuccess}
		<div class="space-y-4">
			<p class="font-medium text-green-600 dark:text-green-400">{t.trainingSubmitted}</p>
			<div class="flex justify-end gap-2">
				<a href="/championships" class="text-sm text-blue-600 hover:underline dark:text-blue-400">
					{t.viewChampionships}
				</a>
				<Button color="alternative" onclick={() => (submitModalOpen = false)}>{t.close}</Button>
			</div>
		</div>
	{:else}
		<div class="space-y-4">
			<p class="text-sm text-surface-600 dark:text-surface-300">{t.trainingSubmitDescription}</p>
			<div>
				<p class="mb-2 text-sm font-medium">{t.submitToChampionshipLabel}</p>
				{#if championships.length}
					<ul class="max-h-48 space-y-1 overflow-y-auto">
						{#each championships as championship (championship.id)}
							<li>
								<label
									class="flex cursor-pointer items-center gap-2 rounded p-2 hover:bg-gray-50 dark:hover:bg-gray-700"
								>
									<input
										type="checkbox"
										checked={selectedChampIds.has(championship.id)}
										onchange={() => toggleChampionship(championship.id)}
										class="rounded"
									/>
									<span>{championship.name}</span>
								</label>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="text-sm text-surface-500 dark:text-surface-400">
						{t.noChampionshipsYetCreate}
						<a href="/championships" class="text-blue-600 hover:underline dark:text-blue-400"
							>{t.createOne}</a
						>
					</p>
				{/if}
			</div>
			<div class="flex justify-end gap-2 border-t pt-3">
				<Button color="alternative" onclick={() => (submitModalOpen = false)}>{t.cancel}</Button>
				<Button onclick={submitTraining} disabled={submitting || selectedChampIds.size === 0}>
					{submitting ? t.sending : t.send}
				</Button>
			</div>
		</div>
	{/if}
</Modal>

<GateMoveDialog bind:request={moveRequest} />
