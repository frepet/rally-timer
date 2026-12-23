<script lang="ts">
	import { Badge, Button, Checkbox, Input, Modal, Select, Toggle } from 'flowbite-svelte';
	import {
		AwardOutline,
		EyeOutline,
		PlayOutline,
		RefreshOutline,
		StopOutline,
		TrashBinOutline
	} from 'flowbite-svelte-icons';
	import { SvelteSet } from 'svelte/reactivity';

	import { eventApiUrl } from '$lib/api/eventUrl';
	import { kcFetch as authenticatedFetch } from '$lib/api/kcFetch';
	import { startLiveRefresh } from '$lib/api/liveRefresh';
	import { getAudioCurrentTime, primeAudio, scheduleBeepAt } from '$lib/audio/beep';
	import { primeSpeech, speak } from '$lib/audio/speech';
	import { formatMs } from '$lib/domain/common/duration';
	import { eventReadyToSubmit } from '$lib/domain/events/eventRules';
	import { participantIdsAfterToggle } from '$lib/domain/events/participants';
	import { gateChoices } from '$lib/domain/gates/gateChoices';
	import type { HeatResult, OverallResult } from '$lib/domain/rallycross/heat';
	import { getHeatResults, newFinishers } from '$lib/domain/rallycross/heatResults';
	import { buildRxDisplay } from '$lib/domain/rallycross/liveDisplay';
	import GateMoveDialog, { type GateMoveRequest } from '$lib/features/gates/GateMoveDialog.svelte';
	import GateOptions from '$lib/features/gates/GateOptions.svelte';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { classChipClass } from '$lib/ui/classColor';

	import RallycrossLeaderboard from './RallycrossLeaderboard.svelte';

	let {
		eventId,
		eventName,
		onsubmitted = () => {}
	}: { eventId: number; eventName: string; onsubmitted?: () => void } = $props();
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
	type HeatRow = {
		id: number;
		number: number;
		required_laps: number;
		started_at: number | null;
		closed_at: number | null;
		drivers: string[];
		driver_entries: { id: number; name: string }[];
	};
	type RallycrossState = {
		gate_id: string | null;
		gate_name: string | null;
		cooldown_ms: number;
		started_at: number | null;
		max_per_heat: number;
		required_laps: number;
		heats: HeatRow[];
		active_heat: {
			id: number;
			number: number;
			required_laps: number;
			started_at: number;
			closed_at: null;
		} | null;
	};
	type Driver = { id: number; name: string; class_name: string | null; active: boolean };
	type DriverStanding = {
		driver_id: number;
		driver_name: string;
		class_id: number;
		class_name: string;
		best_total_ms: number | null;
		heat_count: number;
	};
	type Championship = { id: string; name: string };

	let rx = $state<RallycrossState>({
		gate_id: null,
		gate_name: null,
		cooldown_ms: 10000,
		started_at: null,
		max_per_heat: 4,
		required_laps: 3,
		heats: [],
		active_heat: null
	});
	let gates = $state<Gate[]>([]);
	let leaderboard = $state<OverallResult[]>([]);
	let allDrivers = $state<Driver[]>([]);
	let championships = $state<Championship[]>([]);
	let standings = $state<DriverStanding[]>([]);
	let suggestedGroups = $state<number[][]>([]);

	// Config form
	let cooldownSecondsInput = $state(10);
	let maxPerHeatInput = $state(4);
	let requiredLapsInput = $state(3);
	let selectedGateId = $state('');
	let clearing = $state(false);
	let clearModalOpen = $state(false);

	// Heat management
	let selectedDriverIds = new SvelteSet<number>();
	let closeModalOpen = $state(false);
	let creating = $state(false);
	let starting = $state(false);
	let closing = $state(false);
	let startCountdown = $state<number | null>(null);

	// Manual finish order
	let manualOrderModalOpen = $state(false);
	let manualOrderHeatId = $state<number | null>(null);
	let manualOrderDrivers = $state<{ id: number; name: string }[]>([]);
	let savingManualOrder = $state(false);

	// Active drivers modal
	let driversModalOpen = $state(false);
	let driverSearch = $state('');
	const filteredDrivers = $derived.by(() => {
		const q = driverSearch.trim().toLowerCase();
		return allDrivers.filter(
			(d) =>
				!q || d.name.toLowerCase().includes(q) || (d.class_name ?? '').toLowerCase().includes(q)
		);
	});

	// Submit modal
	let submitModalOpen = $state(false);
	let selectedChampIds = new SvelteSet<string>();
	let submitting = $state(false);
	let submitSuccess = $state<string | null>(null);

	const gateOptions = $derived(gateChoices(gates, eventId));
	let moveRequest = $state<GateMoveRequest | null>(null);
	/** Assigns the picked gate, first asking to move it if another event holds it. */
	function pickGate() {
		const held = gateOptions.held.find((h) => h.gate.id === selectedGateId);
		if (!held) return saveConfig();
		moveRequest = {
			...held,
			onmoved: saveConfig,
			oncancel: () => (selectedGateId = rx.gate_id ?? '')
		};
	}

	const rxDisplay = $derived(buildRxDisplay(leaderboard));

	const activeHeatResults = $derived<HeatResult[]>(
		rx.active_heat ? getHeatResults(leaderboard, rx.active_heat.number) : []
	);

	const tooManySelected = $derived(selectedDriverIds.size > rx.max_per_heat);

	// Finish announcements: speak each driver's name as they complete the heat.
	// Speech needs a user gesture first, so it is enabled by the toggle or by
	// starting a heat. Plain (non-reactive) bookkeeping of who has been announced.
	let announceFinishers = $state(false);
	let announcedHeatId: number | null = null;
	let announcedIds: number[] = [];

	function enableAnnouncements(heatId: number | null, alreadyFinished: number[]) {
		primeSpeech();
		announcedHeatId = heatId;
		announcedIds = alreadyFinished;
		announceFinishers = true;
	}

	function toggleAnnouncements(enabled: boolean) {
		if (!enabled) {
			announceFinishers = false;
			return;
		}
		// Don't announce drivers who finished before the toggle was switched on.
		enableAnnouncements(
			rx.active_heat?.id ?? null,
			activeHeatResults.filter((r) => r.finished).map((r) => r.driver_id)
		);
	}

	$effect(() => {
		const heatId = rx.active_heat?.id ?? null;
		const results = activeHeatResults;
		if (!announceFinishers || heatId === null) return;
		if (announcedHeatId !== heatId) {
			announcedHeatId = heatId;
			announcedIds = [];
		}
		for (const f of newFinishers(results, announcedIds)) {
			announcedIds.push(f.driver_id);
			speak(t.speechRxFinished(f.driver_name, f.position));
		}
	});

	async function loadState(syncForm = false) {
		const res = await kcFetch('/api/rallycross');
		if (!res.ok) return;
		rx = (await res.json()) as RallycrossState;
		if (syncForm) {
			cooldownSecondsInput = Math.round(rx.cooldown_ms / 1000);
			maxPerHeatInput = rx.max_per_heat;
			requiredLapsInput = rx.required_laps;
			selectedGateId = rx.gate_id ?? '';
		}
	}

	async function loadLeaderboard() {
		const res = await kcFetch('/api/rallycross/leaderboard');
		if (!res.ok) return;
		leaderboard = await res.json();
	}

	async function loadSuggest() {
		const res = await kcFetch('/api/rallycross/suggest-heat');
		if (!res.ok) return;
		const data = await res.json();
		suggestedGroups = data.groups ?? [];
		standings = data.standings ?? [];
	}

	async function loadGates() {
		const res = await kcFetch('/api/gate');
		if (!res.ok) return;
		gates = await res.json();
	}

	async function loadAllDrivers() {
		const res = await kcFetch(`/api/events/${eventId}/participants`);
		if (!res.ok) return;
		allDrivers = (await res.json()).drivers;
	}

	async function toggleDriver(id: number, active: boolean) {
		const res = await kcFetch(`/api/events/${eventId}/participants`, {
			method: 'PUT',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ driver_ids: participantIdsAfterToggle(allDrivers, id, active) })
		});
		if (!res.ok) {
			alert(await res.text());
			return;
		}
		await loadAllDrivers();
	}

	const canSubmit = $derived(
		eventReadyToSubmit(
			rx.heats.map((heat) => heat.closed_at !== null),
			rx.gate_id !== null
		)
	);

	async function openSubmitModal() {
		const res = await kcFetch('/api/championship');
		if (res.ok) championships = await res.json();
		selectedChampIds.clear();
		submitSuccess = null;
		submitModalOpen = true;
	}

	function toggleChampionship(id: string) {
		if (selectedChampIds.has(id)) selectedChampIds.delete(id);
		else selectedChampIds.add(id);
	}

	async function submitRallycross() {
		if (selectedChampIds.size === 0) return;
		submitting = true;
		try {
			const res = await kcFetch('/api/rallycross/submit', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ championship_ids: [...selectedChampIds] })
			});
			if (!res.ok) throw new Error(await res.text());
			const { id } = (await res.json()) as { id: string };
			submitSuccess = id;
			onsubmitted();
		} catch (e) {
			alert(t.rxSubmitFailed + (e as Error).message);
		} finally {
			submitting = false;
		}
	}

	async function saveConfig() {
		try {
			const cooldown_ms = Math.max(0, Math.round(cooldownSecondsInput * 1000));
			const gate_id = selectedGateId || null;
			const res = await kcFetch('/api/rallycross', {
				method: 'PATCH',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({
					gate_id,
					cooldown_ms,
					max_per_heat: maxPerHeatInput,
					required_laps: requiredLapsInput
				})
			});
			if (!res.ok) throw new Error(await res.text());
			await Promise.all([loadState(true), loadGates()]);
		} catch (e) {
			alert(t.rxSaveFailed + (e as Error).message);
		}
	}

	async function clearSession() {
		clearing = true;
		try {
			const res = await kcFetch('/api/rallycross', { method: 'DELETE' });
			if (!res.ok) throw new Error(await res.text());
			clearModalOpen = false;
			await Promise.all([loadState(true), loadLeaderboard(), loadSuggest()]);
		} catch (e) {
			alert(t.rxClearFailed + (e as Error).message);
		} finally {
			clearing = false;
		}
	}

	function selectGroup(group: number[]) {
		selectedDriverIds.clear();
		for (const id of group) selectedDriverIds.add(id);
	}

	function toggleDriverSelection(id: number) {
		if (selectedDriverIds.has(id)) selectedDriverIds.delete(id);
		else selectedDriverIds.add(id);
	}

	async function createHeat() {
		if (selectedDriverIds.size === 0) return;
		creating = true;
		try {
			const res = await kcFetch('/api/rallycross/heat', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ driver_ids: [...selectedDriverIds] })
			});
			if (!res.ok) throw new Error(await res.text());
			selectedDriverIds.clear();
			await Promise.all([loadState(), loadLeaderboard(), loadSuggest()]);
		} catch (e) {
			alert(t.rxCreateFailed + (e as Error).message);
		} finally {
			creating = false;
		}
	}

	async function startHeat(heatId: number) {
		enableAnnouncements(heatId, []);
		await primeAudio();
		const t0 = getAudioCurrentTime();
		for (let i = 5; i >= 1; i--) {
			scheduleBeepAt(t0 + (5 - i), 880, 0.35);
		}
		scheduleBeepAt(t0 + 5, 1000, 0.6, 0.6);

		for (let i = 5; i >= 1; i--) {
			startCountdown = i;
			await new Promise<void>((r) => setTimeout(r, 1000));
		}
		startCountdown = null;

		starting = true;
		try {
			const res = await kcFetch(`/api/rallycross/heat/${heatId}/start`, { method: 'POST' });
			if (!res.ok) throw new Error(await res.text());
			await Promise.all([loadState(), loadLeaderboard()]);
		} catch (e) {
			alert(t.rxStartFailed + (e as Error).message);
		} finally {
			starting = false;
		}
	}

	async function deleteHeat(heatId: number, heatNumber: number) {
		if (!confirm(t.rxDeleteHeatConfirm(heatNumber))) return;
		try {
			const res = await kcFetch(`/api/rallycross/heat/${heatId}`, { method: 'DELETE' });
			if (!res.ok) throw new Error(await res.text());
			await Promise.all([loadState(), loadLeaderboard(), loadSuggest()]);
		} catch (e) {
			alert(t.rxDeleteHeatFailed + (e as Error).message);
		}
	}

	function openManualOrder(heat: HeatRow) {
		manualOrderHeatId = heat.id;
		manualOrderDrivers = [...heat.driver_entries];
		manualOrderModalOpen = true;
	}

	function moveDriver(index: number, direction: -1 | 1) {
		const next = [...manualOrderDrivers];
		const swap = index + direction;
		if (swap < 0 || swap >= next.length) return;
		[next[index], next[swap]] = [next[swap], next[index]];
		manualOrderDrivers = next;
	}

	async function saveManualOrder() {
		if (!manualOrderHeatId || manualOrderDrivers.length === 0) return;
		savingManualOrder = true;
		try {
			const res = await kcFetch(`/api/rallycross/heat/${manualOrderHeatId}/close-manual`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ finish_order: manualOrderDrivers.map((d) => d.id) })
			});
			if (!res.ok) throw new Error(await res.text());
			manualOrderModalOpen = false;
			await Promise.all([loadState(), loadLeaderboard(), loadSuggest()]);
		} catch (e) {
			alert(t.rxManualCloseFailed + (e as Error).message);
		} finally {
			savingManualOrder = false;
		}
	}

	async function closeHeat(heatId: number) {
		closing = true;
		try {
			const res = await kcFetch(`/api/rallycross/heat/${heatId}/close`, { method: 'POST' });
			if (!res.ok) throw new Error(await res.text());
			closeModalOpen = false;
			await Promise.all([loadState(), loadLeaderboard(), loadSuggest()]);
		} catch (e) {
			alert(t.rxCloseFailed + (e as Error).message);
		} finally {
			closing = false;
		}
	}

	$effect(() => {
		loadState(true);
		loadGates();
		loadLeaderboard();
		loadAllDrivers();
		loadSuggest();
		const stopLive = startLiveRefresh(
			() => {
				loadState();
				loadLeaderboard();
				loadSuggest();
			},
			10000,
			eventId
		);
		return () => stopLive();
	});
</script>

<div class="page">
	<!-- Config card -->
	<section class="panel panel-body">
		<div class="mb-3 flex items-baseline justify-between gap-2">
			<p class="panel-title">
				{t.rxHeading}
			</p>
			<div class="flex items-center gap-2">
				{#if rx.active_heat}
					<Badge color="green">{t.rxStatusHeatInProgress(rx.active_heat.number)}</Badge>
				{:else if rx.heats.length}
					<Badge color="gray">{t.rxStatusHeatsRun(rx.heats.length)}</Badge>
				{:else}
					<Badge color="gray">{t.rxStatusNotStarted}</Badge>
				{/if}
			</div>
		</div>

		{#if auth.isAdmin}
			<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
				<div>
					<label for="rxGate" class="field-label">{t.rxFinishGate}</label>
					<Select id="rxGate" bind:value={selectedGateId} onchange={pickGate}>
						<option value="">{t.rxChooseGate}</option>
						<GateOptions free={gateOptions.free} held={gateOptions.held} />
					</Select>
				</div>
				<div>
					<label for="rxCooldown" class="field-label">{t.rxCooldownLabel}</label>
					<Input
						id="rxCooldown"
						type="number"
						min="0"
						step="0.1"
						bind:value={cooldownSecondsInput}
						onchange={saveConfig}
					/>
				</div>
				<div>
					<label for="rxMax" class="field-label">{t.rxMaxPerHeat}</label>
					<Input
						id="rxMax"
						type="number"
						min="1"
						step="1"
						bind:value={maxPerHeatInput}
						onchange={saveConfig}
					/>
				</div>
				<div>
					<label for="rxLaps" class="field-label">{t.rxLapsLabel}</label>
					<Input
						id="rxLaps"
						type="number"
						min="1"
						step="1"
						bind:value={requiredLapsInput}
						onchange={saveConfig}
					/>
				</div>
			</div>

			<div
				class="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-200 pt-4 dark:border-gray-700"
			>
				<Button color="alternative" onclick={() => (driversModalOpen = true)}>
					{t.activeDriversButton}
				</Button>
				{#if leaderboard.length}
					<Button
						color="alternative"
						onclick={openSubmitModal}
						disabled={!canSubmit}
						title={t.eventSubmissionWarning}
					>
						<AwardOutline size="sm" class="mr-1" />
						{t.submitToChampionshipButton}
					</Button>
				{/if}
				{#if !rx.gate_id}
					<span class="text-xs text-gray-500">{t.rxAssignGateFirst}</span>
				{/if}
				{#if rx.heats.length}
					<button
						type="button"
						class="ml-auto inline-flex items-center gap-1 rounded px-2 py-1 text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
						onclick={() => (clearModalOpen = true)}
					>
						<RefreshOutline size="sm" />
						{t.rxClearHeading}
					</button>
				{/if}
			</div>
		{:else}
			<p class="text-sm text-surface-500 dark:text-surface-400">
				{t.rxConfigSummary(
					rx.gate_name ?? '—',
					Math.round(rx.cooldown_ms / 1000),
					rx.max_per_heat,
					rx.required_laps
				)}
			</p>
		{/if}
	</section>

	<!-- Active heat -->
	{#if rx.active_heat}
		<section class="panel panel-body">
			<div class="mb-3 flex items-center justify-between gap-2">
				<div class="flex items-center gap-2">
					<p class="font-semibold">{t.rxHeatLabel(rx.active_heat.number)}</p>
					<Badge color="green">{t.rxStatusInProgress}</Badge>
					<Toggle
						size="small"
						class="ml-2"
						checked={announceFinishers}
						onchange={(e) => toggleAnnouncements((e.currentTarget as HTMLInputElement).checked)}
					>
						{t.rxAnnounceFinishers}
					</Toggle>
				</div>
				{#if auth.isAdmin}
					<Button color="red" size="sm" onclick={() => (closeModalOpen = true)} disabled={closing}>
						<StopOutline size="sm" class="mr-1" />
						{t.rxCloseHeat}
					</Button>
				{/if}
			</div>
			<p class="mb-3 text-sm text-gray-500">{t.rxRequiredLaps(rx.active_heat.required_laps)}</p>
			{#if activeHeatResults.length}
				<div class="overflow-x-auto">
					<table class="w-full text-sm">
						<thead>
							<tr
								class="border-b border-gray-200 text-left text-xs text-gray-500 dark:border-gray-700"
							>
								<th class="pr-4 pb-1">#</th>
								<th class="pr-4 pb-1">{t.driverHeader}</th>
								<th class="pr-4 pb-1 text-right">{t.rxLapsColumn}</th>
								<th class="pr-4 pb-1 text-right">{t.rxBestLap}</th>
								<th class="pb-1 text-right">{t.totalLabel}</th>
							</tr>
						</thead>
						<tbody>
							{#each activeHeatResults as r, i (r.driver_id)}
								<tr
									class="border-b border-gray-100 dark:border-gray-800 {r.finished
										? 'text-gray-900 dark:text-white'
										: 'text-surface-500 dark:text-surface-400'}"
								>
									<td class="py-1.5 pr-4 font-mono">{r.finished ? i + 1 : '—'}</td>
									<td class="py-1.5 pr-4">
										<span class="font-medium">{r.driver_name}</span>
										<span class="chip ml-1 {classChipClass(r.class_name)}">{r.class_name}</span>
										{#if r.dnf}<Badge color="red" class="ml-1 text-xs">DNF</Badge>{/if}
									</td>
									<td class="py-1.5 pr-4 text-right font-mono">
										{r.lap_count}/{rx.active_heat.required_laps}
									</td>
									<td class="py-1.5 pr-4 text-right font-mono">{formatMs(r.best_lap_ms)}</td>
									<td class="py-1.5 text-right font-mono">{formatMs(r.total_ms)}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{:else}
				<p class="text-sm text-gray-500">{t.rxWaitingForDrivers}</p>
			{/if}
		</section>
	{:else}
		{@const pendingHeat = rx.heats.find((h) => h.started_at === null && h.closed_at === null)}
		{#if pendingHeat}
			<!-- Pending heat waiting to start -->
			<section class="panel panel-body">
				<div class="flex items-center justify-between gap-2">
					<div class="flex items-center gap-2">
						<p class="font-semibold">{t.rxHeatLabel(pendingHeat.number)}</p>
						<Badge color="yellow">{t.rxStatusNotStarted}</Badge>
					</div>
					{#if auth.isAdmin}
						<div class="flex items-center gap-2">
							<Button
								color="alternative"
								size="sm"
								onclick={() => openManualOrder(pendingHeat)}
								disabled={startCountdown !== null || starting}
							>
								{t.rxManualOrder}
							</Button>
							<Button
								size="sm"
								onclick={() => startHeat(pendingHeat.id)}
								disabled={startCountdown !== null || starting || !rx.gate_id}
							>
								<PlayOutline size="sm" class="mr-1" />
								{startCountdown !== null
									? startCountdown
									: starting
										? t.rxStartingHeat
										: t.rxStartHeat}
							</Button>
						</div>
					{/if}
				</div>
				{#if !rx.gate_id}
					<p class="mt-2 text-sm text-yellow-600">{t.rxAssignGateBeforeStart}</p>
				{/if}
			</section>
		{:else if auth.isAdmin}
			<!-- Create next heat -->
			<section class="panel panel-body">
				<h3 class="section-heading mb-3 font-semibold">{t.rxCreateNextHeat}</h3>

				{#if suggestedGroups.length}
					<div class="mb-4">
						<p class="mb-2 text-sm text-gray-500">{t.rxSuggestedGroups}</p>
						<div class="flex flex-wrap gap-2">
							{#each suggestedGroups as group, gi (group.join('-'))}
								<Button
									size="xs"
									color={[...selectedDriverIds].sort((a, b) => a - b).join() ===
									[...group].sort((a, b) => a - b).join()
										? 'blue'
										: 'alternative'}
									onclick={() => selectGroup(group)}
								>
									{t.rxGroupLabel(gi + 1)}
									({group
										.map((id) => standings.find((s) => s.driver_id === id)?.driver_name ?? id)
										.join(', ')})
								</Button>
							{/each}
						</div>
					</div>
				{/if}

				<div class="mb-4">
					<p class="mb-2 text-sm text-gray-500">
						{t.rxSelectDrivers(selectedDriverIds.size, rx.max_per_heat)}
					</p>
					<div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
						{#each standings as s (s.driver_id)}
							<div class="flex items-center gap-2">
								<Checkbox
									checked={selectedDriverIds.has(s.driver_id)}
									onchange={() => toggleDriverSelection(s.driver_id)}
								/>
								<div>
									<span class="text-sm font-medium">{s.driver_name}</span>
									<span class="chip ml-1 {classChipClass(s.class_name)}">{s.class_name}</span>
									<span class="ml-1 text-xs text-gray-400">· {t.rxHeatCount(s.heat_count)}</span>
								</div>
							</div>
						{/each}
					</div>
					{#if tooManySelected}
						<p class="mt-2 text-sm text-yellow-600">{t.rxTooManyDrivers(rx.max_per_heat)}</p>
					{/if}
				</div>

				<Button
					onclick={createHeat}
					disabled={creating || selectedDriverIds.size === 0 || tooManySelected}
				>
					{creating ? t.creating : t.rxCreateHeat(selectedDriverIds.size)}
				</Button>
			</section>
		{/if}
	{/if}

	<!-- Heat list -->
	{#if rx.heats.length}
		<section class="panel panel-body">
			<h3 class="section-heading mb-3 font-semibold">{t.rxHeatsHeading}</h3>
			<div class="space-y-1">
				{#each rx.heats as h (h.id)}
					<div class="rounded px-2 py-1.5 text-sm odd:bg-gray-50 dark:odd:bg-gray-700/30">
						<div class="flex items-center justify-between">
							<div class="flex items-center gap-2">
								<span class="font-medium">{t.rxHeatLabel(h.number)}</span>
								{#if h.closed_at !== null}
									<Badge color="gray">{t.rxStatusDone}</Badge>
								{:else if h.started_at !== null}
									<Badge color="green">{t.rxStatusInProgress}</Badge>
								{:else}
									<Badge color="yellow">{t.rxStatusNotStarted}</Badge>
								{/if}
							</div>
							<div class="flex items-center gap-1">
								<a
									href="/rallycross/heat/{h.id}?event_id={eventId}"
									data-sveltekit-reload
									class="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-700 dark:hover:text-gray-300"
									title={t.rxViewEvents}
								>
									<EyeOutline size="xs" />
								</a>
								{#if auth.isAdmin}
									<button
										type="button"
										class="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-red-500 dark:hover:bg-gray-700 dark:hover:text-red-400"
										onclick={() => deleteHeat(h.id, h.number)}
									>
										<TrashBinOutline size="xs" />
									</button>
								{/if}
							</div>
						</div>
						{#if h.closed_at === null && h.drivers.length}
							<p class="mt-0.5 text-xs text-gray-400">{h.drivers.join(', ')}</p>
						{/if}
					</div>
				{/each}
			</div>
		</section>
	{/if}

	<!-- Per-heat results + overall standings -->
	{#if rxDisplay.heats.length || rxDisplay.standings.length}
		<RallycrossLeaderboard standings={rxDisplay.standings} heats={rxDisplay.heats} />
	{/if}
</div>

<!-- Active Drivers Modal -->
<Modal title={t.activeDriversModal} bind:open={driversModalOpen} size="md" autoclose={false}>
	<div class="mb-3">
		<Input size="sm" placeholder={t.searchDriversPlaceholder} bind:value={driverSearch} />
	</div>
	<ul class="max-h-96 space-y-2 overflow-y-auto">
		{#each filteredDrivers as d (d.id)}
			<li class="flex items-center justify-between gap-2 rounded border p-2">
				<span>{d.name}{d.class_name ? ` — ${d.class_name}` : ''}</span>
				{#if auth.isAdmin}
					<Toggle checked={d.active} onchange={() => toggleDriver(d.id, !d.active)} size="small" />
				{:else}
					<Badge color={d.active ? 'green' : 'gray'}>{d.active ? t.active : t.inactive}</Badge>
				{/if}
			</li>
		{/each}
		{#if !filteredDrivers.length}
			<li class="text-surface-500 dark:text-surface-400">
				{driverSearch ? t.noMatches : t.noDrivers}
			</li>
		{/if}
	</ul>
	<div class="mt-4 border-t pt-3">
		<a href="/drivers" class="text-sm text-blue-600 hover:underline dark:text-blue-400">
			{t.manageAddDrivers}
		</a>
	</div>
</Modal>

<!-- Submit to Championship Modal -->
<Modal title={t.rxSubmitModal} bind:open={submitModalOpen} size="md" autoclose={false}>
	{#if submitSuccess}
		<div class="space-y-4">
			<p class="font-medium text-green-600 dark:text-green-400">{t.rxSubmitted}</p>
			<div class="flex justify-end gap-2">
				<a href="/championships" class="text-sm text-blue-600 hover:underline dark:text-blue-400">
					{t.viewChampionships}
				</a>
				<Button color="alternative" onclick={() => (submitModalOpen = false)}>{t.close}</Button>
			</div>
		</div>
	{:else}
		<div class="space-y-4">
			<p class="text-sm text-amber-700 dark:text-amber-300">{t.eventSubmissionWarning}</p>
			<div>
				<p class="field-label">{t.eventName}</p>
				<p class="font-semibold text-surface-900 dark:text-white">{eventName}</p>
			</div>
			<div>
				<p class="mb-2 text-sm font-medium">{t.submitToChampionshipLabel}</p>
				{#if championships.length}
					<ul class="max-h-48 space-y-1 overflow-y-auto">
						{#each championships as c (c.id)}
							<li>
								<label
									class="flex cursor-pointer items-center gap-2 rounded p-2 hover:bg-gray-50 dark:hover:bg-gray-700"
								>
									<input
										type="checkbox"
										checked={selectedChampIds.has(c.id)}
										onchange={() => toggleChampionship(c.id)}
										class="rounded"
									/>
									<span>{c.name}</span>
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
				<Button onclick={submitRallycross} disabled={submitting || selectedChampIds.size === 0}>
					{submitting ? t.sending : t.send}
				</Button>
			</div>
		</div>
	{/if}
</Modal>

<!-- Clear Modal -->
<Modal title={t.rxClearHeading} bind:open={clearModalOpen} size="sm" autoclose={false}>
	<div class="space-y-4">
		<p class="text-gray-700 dark:text-gray-300">{t.rxClearDescription}</p>
		<div class="flex justify-end gap-2 border-t pt-3">
			<Button color="alternative" onclick={() => (clearModalOpen = false)}>{t.cancel}</Button>
			<Button color="red" onclick={clearSession} disabled={clearing}>
				{clearing ? t.clearing : t.clearAction}
			</Button>
		</div>
	</div>
</Modal>

<!-- Manual Finish Order Modal -->
<Modal title={t.rxManualOrderTitle} bind:open={manualOrderModalOpen} size="sm" autoclose={false}>
	<div class="space-y-4">
		<p class="text-sm text-surface-500 dark:text-surface-400">{t.rxManualOrderHint}</p>
		<ul class="space-y-2">
			{#each manualOrderDrivers as driver, i (driver.id)}
				<li
					class="flex items-center gap-2 rounded border border-gray-200 px-3 py-2 dark:border-gray-600"
				>
					<span class="w-5 text-right font-mono text-sm font-semibold text-gray-500">{i + 1}.</span>
					<span class="flex-1 text-sm font-medium">{driver.name}</span>
					<div class="flex flex-col gap-0.5">
						<button
							type="button"
							class="rounded px-1 text-xs text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-30 dark:hover:bg-gray-700"
							disabled={i === 0}
							onclick={() => moveDriver(i, -1)}
							aria-label={t.moveUp}>▲</button
						>
						<button
							type="button"
							class="rounded px-1 text-xs text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-30 dark:hover:bg-gray-700"
							disabled={i === manualOrderDrivers.length - 1}
							onclick={() => moveDriver(i, 1)}
							aria-label={t.moveDown}>▼</button
						>
					</div>
				</li>
			{/each}
		</ul>
		<div class="flex justify-end gap-2 border-t pt-3">
			<Button color="alternative" onclick={() => (manualOrderModalOpen = false)}>{t.cancel}</Button>
			<Button
				onclick={saveManualOrder}
				disabled={savingManualOrder || manualOrderDrivers.length === 0}
			>
				{savingManualOrder ? t.rxSavingOrder : t.rxSaveOrder}
			</Button>
		</div>
	</div>
</Modal>

<!-- Close Heat Modal -->
<Modal title={t.rxCloseHeatTitle} bind:open={closeModalOpen} size="sm" autoclose={false}>
	<div class="space-y-4">
		<p class="text-gray-700 dark:text-gray-300">
			{t.rxCloseHeatDescription(rx.active_heat?.required_laps ?? 0)}
		</p>
		<div class="flex justify-end gap-2 border-t pt-3">
			<Button color="alternative" onclick={() => (closeModalOpen = false)}>{t.cancel}</Button>
			<Button
				color="red"
				onclick={() => rx.active_heat && closeHeat(rx.active_heat.id)}
				disabled={closing}
			>
				{closing ? t.rxClosingHeat : t.rxCloseHeat}
			</Button>
		</div>
	</div>
</Modal>

<GateMoveDialog bind:request={moveRequest} />
