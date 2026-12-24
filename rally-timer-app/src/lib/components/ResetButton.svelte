<script lang="ts">
	import { RefreshOutline } from 'flowbite-svelte-icons';
	import type { Snippet } from 'svelte';

	/** Opens a confirmation before something is cleared. */
	let {
		onclick,
		children,
		class: extraClass = ''
	}: { onclick: () => void; children: Snippet; class?: string } = $props();
</script>

<button
	type="button"
	class="inline-flex items-center gap-1 rounded px-2 py-1 text-sm font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30 {extraClass}"
	{onclick}
>
	<RefreshOutline size="sm" />
	{@render children()}
</button>
