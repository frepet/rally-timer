<script lang="ts">
	import { onDestroy } from 'svelte';

	import { latestAnswer } from '$lib/api/latestAnswer';
	import { startPolling } from '$lib/api/polling';
	import { closeAudio } from '$lib/audio/beep';
	import type { Gate } from '$lib/contracts/gates';
	import { driverNamesByTag } from '$lib/domain/drivers/driverLists';
	import { fetchDrivers } from '$lib/features/drivers/driverActions';
	import { fetchGates } from '$lib/features/gates/gateActions';
	import PassConsole from '$lib/features/gates/PassConsole.svelte';
	import { PassMonitor } from '$lib/features/gates/passMonitor.svelte';
	import PendingGates from '$lib/features/gates/PendingGates.svelte';
	import RegisteredGates from '$lib/features/gates/RegisteredGates.svelte';
	import { auth } from '$lib/stores/auth.svelte';

	/** Null until loaded. */
	let gates = $state.raw<Gate[] | null>(null);
	let driverNames = $state.raw<ReadonlyMap<string, string>>(new Map());
	const pending = $derived(gates?.filter((gate) => gate.status === 'pending') ?? []);
	const registered = $derived(gates?.filter((gate) => gate.status !== 'pending') ?? null);
	const monitor = new PassMonitor();

	const loadGates = latestAnswer(fetchGates, (answer) => (gates = answer));

	$effect(() => startPolling(loadGates));
	$effect(() => startPolling(async () => (driverNames = driverNamesByTag(await fetchDrivers()))));
	$effect(() => monitor.connect());
	onDestroy(closeAudio);
</script>

<div class="page">
	{#if auth.isAdmin && pending.length}
		<PendingGates gates={pending} onchanged={loadGates} />
	{/if}
	<RegisteredGates gates={registered} passingIds={monitor.passingIds} onchanged={loadGates} />
	<PassConsole passes={monitor.passes} gates={gates ?? []} {driverNames} />
</div>
