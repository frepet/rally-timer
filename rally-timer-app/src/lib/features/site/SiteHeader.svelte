<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { BarsOutline, CloseOutline } from 'flowbite-svelte-icons';

	import { t } from '$lib/stores/locale.svelte';
	import AdventCandles from '$lib/themes/christmas/AdventCandles.svelte';
	import type { SiteTheme } from '$lib/themes/siteTheme';

	import LoginButton from './LoginButton.svelte';
	import MobileMenu from './MobileMenu.svelte';
	import SitePreferences from './SitePreferences.svelte';
	import SiteTitle from './SiteTitle.svelte';

	let { title, theme }: { title: string; theme: SiteTheme } = $props();

	const MENU_ID = 'mobile-menu';
	let menuOpen = $state(false);
	afterNavigate(() => (menuOpen = false));
</script>

<header class="border-b border-surface-200/80 bg-white dark:border-white/8 dark:bg-surface-900">
	<div class="checker h-2" aria-hidden="true"></div>
	<div class="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-4 sm:px-6">
		<div class="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
			<a href="/" class="site-logo shrink-0" aria-label={title}>
				<img src="/icon-black.png" alt={t.logoAlt} class="h-14 w-auto sm:h-20 dark:hidden" />
				<img src="/icon-white.png" alt={t.logoAlt} class="hidden h-14 w-auto sm:h-20 dark:block" />
			</a>
			<SiteTitle {title} />
		</div>
		{#if theme === 'christmas'}
			<div class="hidden shrink-0 md:block"><AdventCandles /></div>
		{/if}
		<div class="flex shrink-0 items-center gap-1">
			<SitePreferences {theme} class="hidden sm:flex" />
			<LoginButton class="hidden sm:inline-flex" />
			<button
				type="button"
				class="rounded-lg p-2 text-surface-600 hover:bg-surface-100 lg:hidden dark:text-surface-300 dark:hover:bg-white/10"
				aria-label={t.toggleMenu}
				aria-expanded={menuOpen}
				aria-controls={MENU_ID}
				onclick={() => (menuOpen = !menuOpen)}
			>
				{#if menuOpen}<CloseOutline />{:else}<BarsOutline />{/if}
			</button>
		</div>
	</div>
	{#if menuOpen}<MobileMenu id={MENU_ID} {theme} />{/if}
</header>

<style>
	/* A chequered flag */
	.checker {
		background-color: #fff;
		background-image:
			linear-gradient(45deg, #111 25%, transparent 25%, transparent 75%, #111 75%),
			linear-gradient(45deg, #111 25%, transparent 25%, transparent 75%, #111 75%);
		background-size: 8px 8px;
		background-position:
			0 0,
			4px 4px;
	}
	:global(.dark) .checker {
		opacity: 0.55;
	}
</style>
