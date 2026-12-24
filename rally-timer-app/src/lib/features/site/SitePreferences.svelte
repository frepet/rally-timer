<script lang="ts">
	import { auth } from '$lib/stores/auth.svelte';
	import type { SiteTheme } from '$lib/themes/siteTheme';

	import DarkModeToggle from './DarkModeToggle.svelte';
	import LanguageSwitcher from './LanguageSwitcher.svelte';
	import ThemeToggle from './ThemeToggle.svelte';

	/** Language, dark mode and, for admins, the theme. */
	let { theme, class: extraClass = '' }: { theme: SiteTheme; class?: string } = $props();
</script>

<div class="flex items-center gap-1 {extraClass}">
	<LanguageSwitcher />
	<DarkModeToggle />
	{#if auth.isAdmin}<ThemeToggle {theme} />{/if}
</div>
