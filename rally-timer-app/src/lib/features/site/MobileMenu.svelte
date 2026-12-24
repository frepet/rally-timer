<script lang="ts">
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import type { SiteTheme } from '$lib/themes/siteTheme';

	import LoginButton from './LoginButton.svelte';
	import NavLink from './NavLink.svelte';
	import { adminLinks, publicLinks } from './navLinks';
	import SitePreferences from './SitePreferences.svelte';

	/** The main menu on narrow screens, with everything that has no room in the header. */
	let { id, theme }: { id: string; theme: SiteTheme } = $props();
</script>

<nav {id} class="border-t border-surface-200 px-4 pt-2 pb-4 lg:hidden dark:border-white/8">
	<div class="grid gap-0.5">
		{#each publicLinks() as link (link.href)}<NavLink {link} />{/each}
		{#if auth.isAdmin}
			<p class="eyebrow mt-3 mb-1 px-3">{t.navAdmin}</p>
			{#each adminLinks() as link (link.href)}<NavLink {link} />{/each}
		{/if}
	</div>
	<div
		class="mt-3 flex items-center justify-between border-t border-surface-200 pt-3 dark:border-white/8"
	>
		<SitePreferences {theme} />
		<LoginButton />
	</div>
</nav>
