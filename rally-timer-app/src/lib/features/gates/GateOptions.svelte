<script lang="ts">
	import type { HeldGate } from '$lib/domain/events/eventPresentation';
	import { t } from '$lib/stores/locale.svelte';

	type Gate = { id: string; name: string | null };
	let { free, held }: { free: Gate[]; held: HeldGate<Gate>[] } = $props();
	const label = (g: Gate) => g.name ?? g.id.slice(0, 8);
</script>

{#each free as g (g.id)}
	<option value={g.id}>{label(g)}</option>
{/each}
{#if held.length}
	<optgroup label={t.gateHeldGroup}>
		{#each held as h (h.gate.id)}
			<option value={h.gate.id}>{label(h.gate)} — {h.holder}</option>
		{/each}
	</optgroup>
{/if}
