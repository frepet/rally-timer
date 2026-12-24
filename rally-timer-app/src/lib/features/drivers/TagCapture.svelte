<script lang="ts">
	import { Select, Toggle } from 'flowbite-svelte';

	import { onGatePass } from '$lib/api/serverEvents';
	import type { Gate } from '$lib/contracts/gates';
	import { gateLabel, isGateOnline } from '$lib/domain/gates/gateStatus';
	import { t } from '$lib/stores/locale.svelte';

	/** Reads tags at a gate that is not timing a stage. */
	let {
		gates,
		active = $bindable(),
		oncapture
	}: {
		gates: Gate[];
		active: boolean;
		/** `addNow` when the driver should be added without waiting for a click. */
		oncapture: (tag: string, addNow: boolean) => void;
	} = $props();

	let gateId = $state('');
	let addAutomatically = $state(false);
	let lastTag = $state<string | null>(null);

	const freeGates = $derived(gates.filter((gate) => gate.stage_id === null));
	const gate = $derived(gates.find(({ id }) => id === gateId));

	$effect(() => {
		if (!active || !gateId) return;
		return onGatePass(({ gate_id, tag }) => {
			if (gate_id !== gateId) return;
			lastTag = tag;
			oncapture(tag, addAutomatically);
		});
	});
</script>

<div>
	<label for="gateSelect" class="field-label">{t.gateCapture}</label>
	<div class="flex items-center gap-2">
		<Select id="gateSelect" placeholder="" bind:value={gateId} class="flex-1" disabled={active}>
			<option value="">{t.manualEntry}</option>
			{#each freeGates as free (free.id)}
				<option value={free.id}>{gateLabel(free)} {isGateOnline(free) ? '🟢' : '⚫'}</option>
			{/each}
		</Select>
		<Toggle bind:checked={active} disabled={!gateId} aria-label={t.gateCapture} />
	</div>
	{#if gate}
		<div class="mt-1 flex items-center gap-2 text-xs">
			<span class="chip {isGateOnline(gate) ? 'chip--ok' : ''}">
				{isGateOnline(gate) ? t.gateOnline : t.gateOffline}
			</span>
			<Toggle bind:checked={addAutomatically} size="small">
				<span class="text-xs opacity-70">{t.addAutomatically}</span>
			</Toggle>
		</div>
	{/if}
	{#if active && lastTag}
		<p class="status-text">
			{t.lastCaptured} <span class="font-mono font-bold">{lastTag}</span>
		</p>
	{/if}
</div>
