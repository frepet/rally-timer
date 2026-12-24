<script lang="ts">
	import { Select } from 'flowbite-svelte';

	import type { EventGateChoice, Gate } from '$lib/contracts/gates';
	import { gateChoices } from '$lib/domain/gates/gateChoices';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import GateMoveDialog, { type GateMoveRequest } from './GateMoveDialog.svelte';
	import GateOptions from './GateOptions.svelte';

	/** Picks the one gate that times a whole event (everything but a rally). */
	let {
		id,
		label,
		eventId,
		gates,
		gateId,
		emptyLabel,
		disabled = false,
		onpick
	}: {
		id: string;
		label: string;
		eventId: number;
		gates: Gate[];
		/** The gate the event has now. */
		gateId: string | null;
		emptyLabel: string;
		disabled?: boolean;
		/** Saves the choice. */
		onpick: (choice: EventGateChoice) => Promise<unknown>;
	} = $props();

	const choices = $derived(gateChoices(gates, eventId));
	let selected = $derived(gateId ?? '');
	let moveRequest = $state<GateMoveRequest | null>(null);
	const saving = new UserAction();

	function showCurrent(): void {
		selected = gateId ?? '';
	}

	async function save(pickedId: string, move: boolean): Promise<void> {
		try {
			await onpick({ gate_id: pickedId || null, move_gate: move });
		} finally {
			showCurrent();
		}
	}

	function pick(): void {
		// The select may lose its choice while the gate is being moved, so it is remembered here.
		const pickedId = selected;
		const held = choices.held.find(({ gate }) => gate.id === pickedId);
		if (held) moveRequest = { ...held, onmove: () => save(pickedId, true), oncancel: showCurrent };
		else saving.run(() => save(pickedId, false), t.saveFailed);
	}
</script>

<div>
	<label for={id} class="field-label">{label}</label>
	<Select
		{id}
		placeholder=""
		bind:value={selected}
		onchange={pick}
		disabled={disabled || saving.running}
	>
		<option value="">{emptyLabel}</option>
		<GateOptions {...choices} />
	</Select>
</div>
<GateMoveDialog bind:request={moveRequest} />
