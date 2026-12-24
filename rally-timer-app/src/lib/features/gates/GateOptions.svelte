<script lang="ts">
	import type { Gate } from '$lib/contracts/gates';
	import type { HeldGate } from '$lib/domain/gates/gateChoices';
	import { gateLabel } from '$lib/domain/gates/gateStatus';
	import { t } from '$lib/stores/locale.svelte';

	/** The options of a gate select: free gates first, then those in use elsewhere. */
	let { free, held }: { free: Gate[]; held: HeldGate<Gate>[] } = $props();
</script>

{#each free as gate (gate.id)}
	<option value={gate.id}>{gateLabel(gate)}</option>
{/each}
{#if held.length}
	<optgroup label={t.gateHeldGroup}>
		{#each held as { gate, holder } (gate.id)}
			<option value={gate.id}>{gateLabel(gate)} — {holder}</option>
		{/each}
	</optgroup>
{/if}
