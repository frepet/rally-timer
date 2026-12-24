<script lang="ts">
	import { auth } from '$lib/stores/auth.svelte';

	import NavLink from './NavLink.svelte';
	import { adminLinks, publicLinks } from './navLinks';
</script>

<!-- The main menu on wide screens; sticks to the top while scrolling. -->
<nav
	class="sticky top-0 z-40 hidden border-b border-surface-200/80 bg-white/85 backdrop-blur-md lg:block dark:border-white/8 dark:bg-surface-900/85"
>
	<div class="mx-auto flex h-12 max-w-6xl items-center gap-0.5 px-4 sm:px-6">
		{#each publicLinks() as link (link.href)}<NavLink {link} />{/each}
		{#if auth.isAdmin}
			<span class="mx-2 h-5 w-px bg-surface-200 dark:bg-white/10" aria-hidden="true"></span>
			{#each adminLinks() as link (link.href)}<NavLink {link} />{/each}
		{/if}
	</div>
</nav>
