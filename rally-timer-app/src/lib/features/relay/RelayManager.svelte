<script lang="ts">
	import { Badge, Button, Input, Modal, Select, Toggle } from 'flowbite-svelte';
	import { PlayOutline, RefreshOutline, StopOutline, TrashBinOutline } from 'flowbite-svelte-icons';

	import { eventApiUrl } from '$lib/api/eventUrl';
	import { kcFetch as authenticatedFetch } from '$lib/api/kcFetch';
	import { startLiveRefresh } from '$lib/api/liveRefresh';
	import { getAudioCurrentTime, primeAudio, scheduleBeepAt } from '$lib/audio/beep';
	import { participantIdsAfterToggle } from '$lib/domain/events/participants';
	import { gateChoices } from '$lib/domain/gates/gateChoices';
	import { relayStartBlocker } from '$lib/domain/relay/adminRules';
	import type { RelayRace } from '$lib/domain/relay/race';
	import { pickTeamColor } from '$lib/domain/relay/teamColors';
	import { unassignedDrivers } from '$lib/domain/relay/unassignedDrivers';
	import GateMoveDialog, { type GateMoveRequest } from '$lib/features/gates/GateMoveDialog.svelte';
	import GateOptions from '$lib/features/gates/GateOptions.svelte';
	import { t } from '$lib/stores/locale.svelte';

	import RelayResults from './RelayResults.svelte';

	let { eventId }: { eventId: number } = $props();
	function kcFetch(url: string, init?: RequestInit): Promise<Response> {
		return authenticatedFetch(eventApiUrl(url, eventId), init);
	}

	type Gate = {
		id: string;
		name: string | null;
		stage_id: number | null;
		assigned_event_id?: number | null;
		assigned_event_name?: string | null;
		stage_name?: string | null;
	};
	type Team = {
		id: number;
		name: string;
		color: string;
		members: { driver_id: number; driver_name: string }[];
	};
	type RelayState = {
		gate_id: string | null;
		gate_name: string | null;
		cooldown_ms: number;
		required_laps: number;
		min_change_ms: number;
		started_at: number | null;
		closed_at: number | null;
		teams: Team[];
		race: RelayRace;
	};
	type Driver = { id: number; name: string; class_name: string | null; active: boolean };

	let relay = $state<RelayState>({
		gate_id: null,
		gate_name: null,
		cooldown_ms: 10000,
		required_laps: 500,
		min_change_ms: 180000,
		started_at: null,
		closed_at: null,
		teams: [],
		race: { status: 'not_started', flag_ms: null, standings: [] }
	});
	let loaded = $state(false);
	let gates = $state<Gate[]>([]);
	let drivers = $state<Driver[]>([]);

	let selectedGateId = $state('');
	let cooldownSeconds = $state(10);
	let requiredLaps = $state(500);
	let minChangeSeconds = $state(180);

	let busy = $state(false);
	let startCountdown = $state<number | null>(null);
	let endModalOpen = $state(false);
	let resetModalOpen = $state(false);
	let driversModalOpen = $state(false);
	let driverSearch = $state('');

	const started = $derived(relay.started_at !== null);
	const gateOptions = $derived(gateChoices(gates, eventId));
	let moveRequest = $state<GateMoveRequest | null>(null);
	/** Assigns the picked gate, first asking to move it if another event holds it. */
	function pickGate() {
		const held = gateOptions.held.find((h) => h.gate.id === selectedGateId);
		if (!held) return saveGate();
		moveRequest = {
			...held,
			onmoved: saveGate,
			oncancel: () => (selectedGateId = relay.gate_id ?? '')
		};
	}
	const unassigned = $derived(unassignedDrivers(drivers, relay.teams));
	const startBlocker = $derived(
		relayStartBlocker(
			relay,
			relay.teams.map((team) => team.members.length)
		)
	);
	const startBlockerText = $derived(
		startBlocker === null
			? ''
			: {
					started: '',
					no_gate: t.relayStartNeedsGate,
					no_teams: t.relayStartNeedsTeams,
					empty_team: t.relayStartEmptyTeam
				}[startBlocker]
	);
	const filteredDrivers = $derived.by(() => {
		const q = driverSearch.trim().toLowerCase();
		return drivers.filter(
			(d) =>
				!q || d.name.toLowerCase().includes(q) || (d.class_name ?? '').toLowerCase().includes(q)
		);
	});

	async function loadState(syncForm = false) {
		const res = await kcFetch('/api/relay');
		if (!res.ok) return;
		relay = await res.json();
		loaded = true;
		if (syncForm) {
			selectedGateId = relay.gate_id ?? '';
			cooldownSeconds = relay.cooldown_ms / 1000;
			requiredLaps = relay.required_laps;
			minChangeSeconds = relay.min_change_ms / 1000;
		}
	}

	async function loadGates() {
		const res = await kcFetch('/api/gate');
		if (res.ok) gates = await res.json();
	}

	async function loadDrivers() {
		const res = await kcFetch(`/api/events/${eventId}/participants`);
		if (res.ok) drivers = (await res.json()).drivers;
	}

	/** Runs a mutation, reports failures, and always reloads the authoritative state. */
	async function mutate(url: string, method: string, body?: unknown): Promise<boolean> {
		busy = true;
		try {
			const res = await kcFetch(url, {
				method,
				headers: body === undefined ? undefined : { 'content-type': 'application/json' },
				body: body === undefined ? undefined : JSON.stringify(body)
			});
			if (!res.ok) throw new Error(await res.text());
			return true;
		} catch (e) {
			alert(t.relayActionFailed + (e as Error).message);
			return false;
		} finally {
			busy = false;
			await loadState(true);
		}
	}

	async function saveGate() {
		await mutate('/api/relay', 'PATCH', { gate_id: selectedGateId || null });
		await loadGates();
	}

	async function saveRules() {
		await mutate('/api/relay', 'PATCH', {
			cooldown_ms: Math.max(0, Math.round(cooldownSeconds * 1000)),
			required_laps: Math.max(1, Math.round(requiredLaps)),
			min_change_ms: Math.max(0, Math.round(minChangeSeconds * 1000))
		});
	}

	async function addTeam() {
		const color = pickTeamColor(relay.teams.map((team) => team.color));
		const base = t.relayColors[color.key];
		const taken = new Set(relay.teams.map((team) => team.name));
		let name = base;
		for (let n = 2; taken.has(name); n++) name = `${base} ${n}`;
		await mutate('/api/relay/teams', 'POST', { name, color: color.hex });
	}

	async function renameTeam(team: Team, name: string) {
		const trimmed = name.trim();
		if (!trimmed || trimmed === team.name) return;
		await mutate(`/api/relay/teams/${team.id}`, 'PATCH', { name: trimmed });
	}

	async function recolorTeam(team: Team, color: string) {
		if (color.toLowerCase() === team.color) return;
		await mutate(`/api/relay/teams/${team.id}`, 'PATCH', { color });
	}

	async function deleteTeam(team: Team) {
		if (!confirm(t.relayDeleteTeamConfirm(team.name))) return;
		await mutate(`/api/relay/teams/${team.id}`, 'DELETE');
	}

	async function placeDriver(driverId: number, value: string) {
		if (value === '') return;
		const teamId = value === 'none' ? null : Number(value);
		await mutate('/api/relay/members', 'PUT', { driver_id: driverId, team_id: teamId });
	}

	async function toggleDriver(id: number, active: boolean) {
		const ok = await mutate(`/api/events/${eventId}/participants`, 'PUT', {
			driver_ids: participantIdsAfterToggle(drivers, id, active)
		});
		if (ok) await loadDrivers();
	}

	async function startRace() {
		await primeAudio();
		const t0 = getAudioCurrentTime();
		for (let i = 5; i >= 1; i--) scheduleBeepAt(t0 + (5 - i), 880, 0.35);
		scheduleBeepAt(t0 + 5, 1000, 0.6, 0.6);
		for (let i = 5; i >= 1; i--) {
			startCountdown = i;
			await new Promise<void>((r) => setTimeout(r, 1000));
		}
		startCountdown = null;
		await mutate('/api/relay/start', 'POST');
	}

	async function endRace() {
		endModalOpen = false;
		await mutate('/api/relay/end', 'POST');
	}

	async function resetRace() {
		resetModalOpen = false;
		await mutate('/api/relay/start', 'DELETE');
	}

	$effect(() => {
		loadState(true);
		loadGates();
		loadDrivers();
		const stop = startLiveRefresh(() => loadState(), 10000, eventId);
		return () => stop();
	});
</script>

<div class="page">
	<!-- Race setup and control -->
	<section class="panel panel-body">
		<div class="mb-3 flex flex-wrap items-baseline justify-between gap-2">
			<p class="panel-title">{t.relayHeading}</p>
			{#if relay.started_at !== null}
				<Badge color={relay.closed_at === null ? 'green' : 'gray'}
					>{t.relayStartedAt(new Date(relay.started_at).toLocaleTimeString())}</Badge
				>
			{/if}
		</div>

		<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
			<div>
				<label for="relayGate" class="field-label">{t.relayGate}</label>
				<Select
					id="relayGate"
					placeholder=""
					bind:value={selectedGateId}
					onchange={pickGate}
					disabled={busy}
				>
					<option value="">{t.relayChooseGate}</option>
					<GateOptions free={gateOptions.free} held={gateOptions.held} />
				</Select>
			</div>
			<div>
				<label for="relayLaps" class="field-label">{t.relayRequiredLaps}</label>
				<Input
					id="relayLaps"
					type="number"
					min="1"
					step="1"
					bind:value={requiredLaps}
					onchange={saveRules}
					disabled={started || busy}
				/>
			</div>
			<div>
				<label for="relayChange" class="field-label">{t.relayMinChange}</label>
				<Input
					id="relayChange"
					type="number"
					min="0"
					step="1"
					bind:value={minChangeSeconds}
					onchange={saveRules}
					disabled={started || busy}
				/>
			</div>
			<div>
				<label for="relayCooldown" class="field-label">{t.relayCooldown}</label>
				<Input
					id="relayCooldown"
					type="number"
					min="0"
					step="0.1"
					bind:value={cooldownSeconds}
					onchange={saveRules}
					disabled={started || busy}
				/>
			</div>
		</div>
		<p class="mt-2 text-xs text-surface-500 dark:text-surface-400">
			{started ? t.relayRulesLocked : t.relayMinChangeHint}
		</p>
		{#if started && relay.closed_at === null && !relay.gate_id}
			<p class="mt-2 text-sm text-yellow-600">{t.relayGateRunningWarning}</p>
		{/if}

		<div
			class="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-200 pt-4 dark:border-gray-700"
		>
			<Button color="alternative" onclick={() => (driversModalOpen = true)}>
				{t.activeDriversButton}
			</Button>
			{#if !started}
				<Button
					onclick={startRace}
					disabled={busy || startCountdown !== null || startBlocker !== null}
					title={startBlockerText}
				>
					<PlayOutline size="sm" class="mr-1" />
					{startCountdown !== null ? startCountdown : busy ? t.relayStarting : t.relayStart}
				</Button>
				{#if loaded && startBlocker}
					<span class="text-xs text-surface-500 dark:text-surface-400">{startBlockerText}</span>
				{/if}
			{:else if relay.closed_at === null}
				<Button color="red" onclick={() => (endModalOpen = true)} disabled={busy}>
					<StopOutline size="sm" class="mr-1" />
					{t.relayEnd}
				</Button>
			{:else}
				<Button onclick={() => mutate('/api/relay/end', 'DELETE')} disabled={busy}>
					<PlayOutline size="sm" class="mr-1" />
					{t.relayResume}
				</Button>
			{/if}
			{#if started}
				<button
					type="button"
					class="ml-auto inline-flex items-center gap-1 rounded px-2 py-1 text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
					onclick={() => (resetModalOpen = true)}
				>
					<RefreshOutline size="sm" />
					{t.relayReset}
				</button>
			{/if}
		</div>
	</section>

	<!-- Teams -->
	<section class="panel panel-body">
		<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
			<p class="panel-title">{t.relayTeamsHeading}</p>
			<Button size="sm" color="alternative" onclick={addTeam} disabled={busy}
				>{t.relayAddTeam}</Button
			>
		</div>
		{#if started}
			<p class="mb-3 text-xs text-surface-500 dark:text-surface-400">{t.relayRosterHint}</p>
		{/if}

		{#if unassigned.length}
			<div class="mb-4 rounded border border-yellow-300 p-3 dark:border-yellow-700">
				<p class="mb-2 text-sm text-yellow-700 dark:text-yellow-400">
					{t.relayUnassignedWarning(unassigned.length)}
				</p>
				<ul class="grid gap-2 sm:grid-cols-2">
					{#each unassigned as d (d.id)}
						<li class="flex items-center justify-between gap-2">
							<span class="text-sm font-medium">{d.name}</span>
							<div class="w-44">
								<Select
									placeholder=""
									size="sm"
									value=""
									disabled={busy || !relay.teams.length}
									onchange={(e) => placeDriver(d.id, (e.currentTarget as HTMLSelectElement).value)}
								>
									<option value="">{t.relayAddToTeam}</option>
									{#each relay.teams as team (team.id)}
										<option value={String(team.id)}>{team.name}</option>
									{/each}
								</Select>
							</div>
						</li>
					{/each}
				</ul>
			</div>
		{/if}

		{#if relay.teams.length}
			<div class="grid gap-4 md:grid-cols-2">
				{#each relay.teams as team (team.id)}
					<div class="rounded border border-surface-200 p-3 dark:border-white/10">
						<div class="mb-2 flex items-center gap-2">
							<input
								type="color"
								class="h-9 w-10 shrink-0 cursor-pointer rounded border border-surface-200 bg-transparent dark:border-white/10"
								value={team.color}
								aria-label={t.relayTeamColor}
								disabled={busy}
								onchange={(e) => recolorTeam(team, (e.currentTarget as HTMLInputElement).value)}
							/>
							<div class="min-w-0 flex-1">
								<Input
									size="sm"
									value={team.name}
									aria-label={t.relayTeamName}
									disabled={busy}
									onchange={(e) => renameTeam(team, (e.currentTarget as HTMLInputElement).value)}
								/>
							</div>
							<button
								type="button"
								class="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-red-500 disabled:opacity-30 dark:hover:bg-gray-700 dark:hover:text-red-400"
								title={t.relayDeleteTeam}
								aria-label={t.relayDeleteTeam}
								disabled={busy || (started && team.members.length > 0)}
								onclick={() => deleteTeam(team)}
							>
								<TrashBinOutline size="sm" />
							</button>
						</div>
						{#if team.members.length}
							<ul class="space-y-1">
								{#each team.members as m (m.driver_id)}
									<li class="flex items-center justify-between gap-2">
										<span class="text-sm">{m.driver_name}</span>
										<div class="w-40">
											<Select
												placeholder=""
												size="sm"
												value=""
												disabled={busy}
												onchange={(e) =>
													placeDriver(m.driver_id, (e.currentTarget as HTMLSelectElement).value)}
											>
												<option value="">{t.relayMoveTo}</option>
												{#each relay.teams.filter((other) => other.id !== team.id) as other (other.id)}
													<option value={String(other.id)}>{other.name}</option>
												{/each}
												<option value="none">{t.relayRemoveMember}</option>
											</Select>
										</div>
									</li>
								{/each}
							</ul>
						{:else}
							<p class="text-sm text-surface-500 dark:text-surface-400">{t.relayNoMembers}</p>
						{/if}
					</div>
				{/each}
			</div>
		{:else}
			<p class="text-sm text-surface-500 dark:text-surface-400">{t.relayNoTeams}</p>
		{/if}
	</section>

	{#if relay.teams.length}
		<RelayResults race={relay.race} requiredLaps={relay.required_laps} />
	{/if}
</div>

<Modal title={t.activeDriversModal} bind:open={driversModalOpen} size="md" autoclose={false}>
	<div class="mb-3">
		<Input size="sm" placeholder={t.searchDriversPlaceholder} bind:value={driverSearch} />
	</div>
	<ul class="max-h-96 space-y-2 overflow-y-auto">
		{#each filteredDrivers as d (d.id)}
			<li class="flex items-center justify-between gap-2 rounded border p-2">
				<span>{d.name}{d.class_name ? ` — ${d.class_name}` : ''}</span>
				<Toggle
					checked={d.active}
					disabled={busy}
					onchange={() => toggleDriver(d.id, !d.active)}
					size="small"
				/>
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

<Modal title={t.relayEndTitle} bind:open={endModalOpen} size="sm" autoclose={false}>
	<div class="space-y-4">
		<p class="text-gray-700 dark:text-gray-300">{t.relayEndDescription}</p>
		<div class="flex justify-end gap-2 border-t pt-3">
			<Button color="alternative" onclick={() => (endModalOpen = false)}>{t.cancel}</Button>
			<Button color="red" onclick={endRace} disabled={busy}>{t.relayEnd}</Button>
		</div>
	</div>
</Modal>

<Modal title={t.relayResetTitle} bind:open={resetModalOpen} size="sm" autoclose={false}>
	<div class="space-y-4">
		<p class="text-gray-700 dark:text-gray-300">{t.relayResetDescription}</p>
		<div class="flex justify-end gap-2 border-t pt-3">
			<Button color="alternative" onclick={() => (resetModalOpen = false)}>{t.cancel}</Button>
			<Button color="red" onclick={resetRace} disabled={busy}>{t.relayReset}</Button>
		</div>
	</div>
</Modal>

<GateMoveDialog bind:request={moveRequest} />
