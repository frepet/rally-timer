<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import {
		Badge,
		Button,
		P,
		Table,
		TableBody,
		TableBodyCell,
		TableBodyRow,
		TableHead,
		TableHeadCell
	} from 'flowbite-svelte';
	import { DotsVerticalOutline, TrashBinOutline } from 'flowbite-svelte-icons';
	import { SvelteSet } from 'svelte/reactivity';

	import { kcFetch } from '$lib/api/kcFetch';
	import { closeAudio, playBeep } from '$lib/audio/beep';
	import { eventTypeChipClass } from '$lib/domain/events/eventPresentation';
	import type { EventType } from '$lib/domain/events/events';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';

	type Gate = {
		id: string;
		name: string | null;
		last_seen: number;
		stage_id: number | null;
		stage_name: string | null;
		assigned_event_id: number | null;
		assigned_event_name: string | null;
		assigned_event_type: EventType | null;
		created_at: number;
		status: string;
	};

	type ConsoleEntry = {
		id: number;
		gate_id: string;
		tag: string;
		rssi: number | null;
		timestamp_ms: number;
	};

	let gates = $state<Gate[]>([]);
	let driverNameByTag = $state<Record<string, string>>({});
	let flashingGates = new SvelteSet<string>();
	let openMenuId = $state<string | null>(null);
	let menuPos = $state({ top: 0, right: 0 });
	let consoleLog = $state<ConsoleEntry[]>([]);
	let consoleEl: HTMLDivElement | null = null;
	let nextEntryId = 0;
	const MAX_LOG = 200;

	const pendingGates = $derived(gates.filter((g) => g.status === 'pending'));
	const acceptedGates = $derived(gates.filter((g) => g.status !== 'pending'));

	function openMenu(e: MouseEvent, id: string) {
		e.stopPropagation();
		if (openMenuId === id) {
			openMenuId = null;
			return;
		}
		const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
		menuPos = { top: rect.bottom + window.scrollY, right: window.innerWidth - rect.right };
		openMenuId = id;
	}

	const menuGate = $derived(gates.find((g) => g.id === openMenuId) ?? null);

	function fmtAge(ts: number): string {
		const sec = Math.floor((Date.now() - ts) / 1000);
		if (sec < 10) return t.justNow;
		if (sec < 60) return `${sec}s ${t.agoSuffix}`;
		const min = Math.floor(sec / 60);
		if (min < 60) return `${min}m ${t.agoSuffix}`;
		return `${Math.floor(min / 60)}h ${t.agoSuffix}`;
	}

	function fmtTime(ts: number): string {
		const dt = new Date(ts);
		const pad = (n: number, len = 2) => String(n).padStart(len, '0');
		return (
			`${pad(dt.getHours())}:${pad(dt.getMinutes())}:${pad(dt.getSeconds())}.` +
			`${pad(dt.getMilliseconds(), 3)}`
		);
	}

	function gateLabel(gate_id: string): string {
		const g = gates.find((x) => x.id === gate_id);
		return g?.name ?? gate_id.slice(0, 8);
	}

	function rssiColor(rssi: number | null): 'green' | 'yellow' | 'red' | 'gray' {
		if (rssi == null) return 'gray';
		if (rssi >= -55) return 'green';
		if (rssi >= -70) return 'yellow';
		return 'red';
	}

	function isOnline(gate: Gate): boolean {
		return Date.now() - gate.last_seen < 30000;
	}

	async function kcFetchJSON<T>(url: string, init?: RequestInit): Promise<T> {
		const res = await kcFetch(url, init);
		if (!res.ok) throw new Error(await res.text());
		return res.json();
	}

	async function loadGates() {
		gates = await kcFetchJSON<Gate[]>('/api/gate');
	}

	async function updateName(gate: Gate) {
		openMenuId = null;
		const newName = prompt(t.enterGateName, gate.name ?? '');
		if (newName === null) return;
		await kcFetchJSON(`/api/gate/${gate.id}`, {
			method: 'PATCH',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ name: newName.trim() || null })
		});
		await loadGates();
	}

	function eventTypeName(type: EventType): string {
		return {
			rally: t.navRally,
			rallycross: t.navRallycross,
			training: t.navTraining,
			relay: t.navRelay
		}[type];
	}

	async function unassignGate(gate: Gate) {
		openMenuId = null;
		if (!confirm(t.unassignGateConfirm(gate.name ?? gate.id))) return;
		await kcFetchJSON(`/api/gate/${gate.id}`, {
			method: 'PATCH',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ stage_id: null })
		});
		await loadGates();
	}

	async function deleteGate(gate: Gate) {
		openMenuId = null;
		if (!confirm(t.deleteGateConfirm(gate.name ?? gate.id))) return;
		await kcFetch(`/api/gate/${gate.id}`, { method: 'DELETE' });
		await loadGates();
	}

	async function acceptGate(gate: Gate) {
		if (!confirm(t.acceptGateConfirm(gate.name ?? gate.id))) return;
		await kcFetchJSON(`/api/gate/${gate.id}`, {
			method: 'PATCH',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ status: 'accepted' })
		});
		await loadGates();
	}

	async function rejectGate(gate: Gate) {
		if (!confirm(t.rejectGateConfirm(gate.name ?? gate.id))) return;
		await kcFetchJSON(`/api/gate/${gate.id}`, {
			method: 'PATCH',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ status: 'rejected' })
		});
		await loadGates();
	}

	function triggerFlash(gateId: string) {
		flashingGates.add(gateId);
		setTimeout(() => {
			flashingGates.delete(gateId);
		}, 2000);
	}

	function beep() {
		playBeep(880, 0.3, 0.3);
	}

	async function loadDrivers() {
		try {
			const res = await kcFetch('/api/driver');
			if (!res.ok) return;
			const rows = (await res.json()) as { name: string; tag: string }[];
			driverNameByTag = Object.fromEntries(rows.map((d) => [d.tag, d.name]));
		} catch {
			/* keep previous mapping */
		}
	}

	let poller: number | null = null;
	let eventSource: EventSource | null = null;

	onMount(async () => {
		await Promise.all([loadGates(), loadDrivers()]);
		poller = window.setInterval(() => {
			loadGates();
			loadDrivers();
		}, 5000);

		eventSource = new EventSource('/api/gate-events/stream');
		eventSource.onmessage = (e) => {
			try {
				const data = JSON.parse(e.data) as {
					gate_id?: string;
					tag?: string;
					rssi?: number | null;
					timestamp_ms?: number;
				};
				if (!data.gate_id) return;

				triggerFlash(data.gate_id);
				beep();

				const entry: ConsoleEntry = {
					id: nextEntryId++,
					gate_id: data.gate_id,
					tag: data.tag ?? '',
					rssi: data.rssi ?? null,
					timestamp_ms: data.timestamp_ms ?? Date.now()
				};
				const next = consoleLog.concat(entry);
				consoleLog = next.length > MAX_LOG ? next.slice(next.length - MAX_LOG) : next;

				tick().then(() => {
					if (consoleEl) consoleEl.scrollTop = consoleEl.scrollHeight;
				});
			} catch {
				/* ignore */
			}
		};
	});

	onDestroy(() => {
		if (poller) clearInterval(poller);
		if (eventSource) eventSource.close();
		closeAudio();
	});

	const menuItemClass =
		'block w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-600';
</script>

<svelte:window onclick={() => (openMenuId = null)} />

<!-- Fixed-position dropdown portal -->
{#if menuGate}
	<div
		role="menu"
		style="position:fixed; top:{menuPos.top}px; right:{menuPos.right}px; z-index:9999;"
		class="min-w-[9rem] rounded-lg bg-white py-1 shadow-lg ring-1 ring-black/5 dark:bg-surface-800 dark:ring-white/10"
		tabindex="-1"
		onclick={(e) => e.stopPropagation()}
		onkeydown={(e) => e.key === 'Escape' && (openMenuId = null)}
	>
		<button type="button" class={menuItemClass} onclick={() => updateName(menuGate)}>
			{t.rename}
		</button>
		{#if menuGate.assigned_event_id !== null}
			<button type="button" class={menuItemClass} onclick={() => unassignGate(menuGate)}>
				{t.disconnect}
			</button>
		{/if}
		<button
			type="button"
			class="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-red-600 hover:bg-gray-100 dark:text-red-400 dark:hover:bg-gray-600"
			onclick={() => deleteGate(menuGate)}
		>
			<TrashBinOutline size="xs" />
			{t.delete}
		</button>
	</div>
{/if}

<div class="page">
	<!-- Pending gates section — only shown when there are pending gates or when admin -->
	{#if auth.isAdmin && pendingGates.length > 0}
		<section class="panel panel-body ring-2 ring-amber-300 dark:ring-amber-600/60">
			<div class="mb-4 flex items-center gap-3">
				<Badge color="yellow" class="text-sm">{pendingGates.length}</Badge>
				<h2 class="panel-title">{t.pendingGatesHeading}</h2>
			</div>
			<Table hoverable>
				<TableHead>
					<TableHeadCell>{t.nameIdHeader}</TableHeadCell>
					<TableHeadCell>{t.lastSeenHeader}</TableHeadCell>
					<TableHeadCell class="text-right">{t.actions}</TableHeadCell>
				</TableHead>
				<TableBody>
					{#each pendingGates as gate (gate.id)}
						<TableBodyRow>
							<TableBodyCell>
								<div class="font-medium">{gate.name ?? '—'}</div>
								<div class="font-mono text-xs opacity-60">{gate.id}</div>
							</TableBodyCell>
							<TableBodyCell>
								<P class="text-sm">{fmtAge(gate.last_seen)}</P>
							</TableBodyCell>
							<TableBodyCell class="text-right">
								<div class="flex items-center justify-end gap-2">
									<Button size="xs" color="green" onclick={() => acceptGate(gate)}>
										{t.acceptGate}
									</Button>
									<Button size="xs" color="red" onclick={() => rejectGate(gate)}>
										{t.rejectGate}
									</Button>
								</div>
							</TableBodyCell>
						</TableBodyRow>
					{/each}
				</TableBody>
			</Table>
		</section>
	{/if}

	<section class="panel panel-body">
		<div class="mb-4 flex items-center justify-between">
			<h2 class="panel-title">{t.registeredGates}</h2>
			<P class="text-sm opacity-60">{t.autoUpdates}</P>
		</div>

		{#if !acceptedGates.length}
			<P class="opacity-70">{t.noGatesRegistered}</P>
		{:else}
			<Table hoverable>
				<TableHead>
					<TableHeadCell>{t.statusHeader}</TableHeadCell>
					<TableHeadCell>{t.nameIdHeader}</TableHeadCell>
					<TableHeadCell>{t.assignedStageHeader}</TableHeadCell>
					<TableHeadCell>{t.lastSeenHeader}</TableHeadCell>
					{#if auth.isAdmin}
						<TableHeadCell class="text-right">{t.actions}</TableHeadCell>
					{/if}
				</TableHead>
				<TableBody>
					{#each acceptedGates as gate (gate.id)}
						<TableBodyRow
							class={flashingGates.has(gate.id)
								? 'animate-pulse bg-green-100 dark:bg-green-900'
								: ''}
						>
							<TableBodyCell>
								{#if gate.status === 'rejected'}
									<Badge color="red">{t.gateRejected}</Badge>
								{:else if isOnline(gate)}
									<Badge color="green">{t.gateOnline}</Badge>
								{:else}
									<Badge color="gray">{t.gateOffline}</Badge>
								{/if}
							</TableBodyCell>
							<TableBodyCell>
								<div class="font-medium">{gate.name ?? '—'}</div>
								<div class="font-mono text-xs opacity-60">{gate.id}</div>
							</TableBodyCell>
							<TableBodyCell>
								{#if gate.assigned_event_id !== null}
									<a
										href="/events/{gate.assigned_event_id}/manage"
										class="font-medium hover:underline">{gate.assigned_event_name}</a
									>
									<div class="mt-1 flex flex-wrap gap-1">
										{#if gate.assigned_event_type}
											<span class="chip {eventTypeChipClass(gate.assigned_event_type)}"
												>{eventTypeName(gate.assigned_event_type)}</span
											>
										{/if}
										{#if gate.stage_name}
											<Badge color="blue">{gate.stage_name}</Badge>
										{/if}
									</div>
								{:else}
									<Badge color="yellow">{t.unassigned}</Badge>
								{/if}
							</TableBodyCell>
							<TableBodyCell>
								<P class="text-sm">{fmtAge(gate.last_seen)}</P>
							</TableBodyCell>
							{#if auth.isAdmin}
								<TableBodyCell class="text-right">
									<button
										type="button"
										onclick={(e) => openMenu(e, gate.id)}
										class="rounded p-1 hover:bg-gray-100 dark:hover:bg-gray-700"
									>
										<DotsVerticalOutline class="text-surface-500 dark:text-surface-400" size="sm" />
									</button>
								</TableBodyCell>
							{/if}
						</TableBodyRow>
					{/each}
				</TableBody>
			</Table>
		{/if}
	</section>

	<section class="panel panel-body">
		<div class="mb-2 flex items-center justify-between">
			<h2 class="panel-title">{t.livePassageConsole}</h2>
			<P class="text-sm opacity-60">{consoleLog.length} / {MAX_LOG}</P>
		</div>
		<P class="mb-3 text-sm opacity-70">{t.passageConsoleDescription}</P>
		<div
			bind:this={consoleEl}
			class="h-96 overflow-y-auto rounded-lg bg-surface-900 p-3 font-mono text-xs text-surface-100 ring-1 ring-black/10 dark:bg-black/40 dark:ring-white/10"
		>
			{#if !consoleLog.length}
				<div class="opacity-50">{t.waitingForPassages}</div>
			{:else}
				{#each consoleLog as entry (entry.id)}
					<div class="flex items-center gap-2 py-0.5">
						<span class="text-gray-400">{fmtTime(entry.timestamp_ms)}</span>
						<span class="text-blue-300">{gateLabel(entry.gate_id)}</span>
						<span class="text-gray-400">tag=</span>
						<span class="text-yellow-200">{entry.tag}</span>
						{#if driverNameByTag[entry.tag]}
							<span class="text-green-300">{driverNameByTag[entry.tag]}</span>
						{/if}
						<span class="ml-auto">
							<Badge color={rssiColor(entry.rssi)}>
								{entry.rssi != null ? `${entry.rssi} dBm` : t.noRssi}
							</Badge>
						</span>
					</div>
				{/each}
			{/if}
		</div>
	</section>
</div>
