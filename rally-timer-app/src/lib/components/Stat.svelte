<script lang="ts">
	import type { Snippet } from 'svelte';

	/** A small value with its label, as shown under a driver's name. */
	let {
		label,
		class: colorClass = '',
		children
	}: {
		label: string;
		/** Colours the label too. */
		class?: string;
		children: Snippet;
	} = $props();
</script>

<span class="stat {colorClass}"
	><span class="stat-label {colorClass ? 'text-current! opacity-70' : ''}">{label}</span
	>{@render children()}</span
>
