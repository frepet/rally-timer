<script lang="ts">
	import { DotsVerticalOutline } from 'flowbite-svelte-icons';
	import type { Snippet } from 'svelte';

	import { t } from '$lib/stores/locale.svelte';

	/** A "⋮" button with a menu of `MenuItem`s. */
	let { children }: { children: Snippet } = $props();

	const EDGE_MARGIN_PX = 8;

	let button = $state<HTMLButtonElement>();
	let menu = $state<HTMLDivElement>();
	let open = $state(false);
	let position = $state('');

	// The menu is placed relative to the window, so that no scrolling container
	// can cut it off, and above the button when there is no room below.
	$effect(() => {
		if (!open || !button || !menu) return;
		const rect = button.getBoundingClientRect();
		const fitsBelow = rect.bottom + menu.offsetHeight + EDGE_MARGIN_PX <= window.innerHeight;
		const vertical = fitsBelow
			? `top: ${rect.bottom}px`
			: `bottom: ${window.innerHeight - rect.top}px`;
		position = `${vertical}; right: ${window.innerWidth - rect.right}px`;
	});

	/** Any click closes the menu, also on one of its items; only its own button toggles it. */
	function onWindowClick(e: MouseEvent): void {
		if (!button?.contains(e.target as Node)) open = false;
	}
</script>

<svelte:window
	onclick={onWindowClick}
	onkeydown={(e) => e.key === 'Escape' && (open = false)}
	onresize={() => (open = false)}
	onscrollcapture={() => (open = false)}
/>

<button
	bind:this={button}
	type="button"
	onclick={() => (open = !open)}
	aria-label={t.actions}
	aria-haspopup="menu"
	aria-expanded={open}
	class="rounded p-1 hover:bg-surface-100 dark:hover:bg-white/10"
>
	<DotsVerticalOutline class="text-surface-500 dark:text-surface-400" size="sm" />
</button>
{#if open}
	<div
		bind:this={menu}
		role="menu"
		style={position}
		class="fixed z-50 min-w-36 rounded-lg bg-white py-1 text-left shadow-lg ring-1 ring-black/5 dark:bg-surface-800 dark:ring-white/10"
	>
		{@render children()}
	</div>
{/if}
