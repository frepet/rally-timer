<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		href,
		onclick,
		danger = false,
		class: extraClass = '',
		children
	}: {
		/** Makes the item a link. */
		href?: string;
		onclick?: () => void;
		danger?: boolean;
		class?: string;
		children: Snippet;
	} = $props();

	const color = $derived(
		danger ? 'text-red-600 dark:text-red-400' : 'text-surface-700 dark:text-surface-200'
	);
</script>

<svelte:element
	this={href ? 'a' : 'button'}
	role="menuitem"
	tabindex="0"
	type={href ? undefined : 'button'}
	{href}
	{onclick}
	class="flex w-full items-center gap-2 px-4 py-2 text-left text-sm hover:bg-surface-100 dark:hover:bg-white/10 {color} {extraClass}"
>
	{@render children()}
</svelte:element>
