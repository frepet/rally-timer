<script lang="ts">
	import { onMount, type Snippet } from 'svelte';

	import '../app.css';
	// After app.css, whose colours it overrides.
	import '$lib/themes/christmas/christmas.css';

	import MainNav from '$lib/features/site/MainNav.svelte';
	import SiteFooter from '$lib/features/site/SiteFooter.svelte';
	import SiteHeader from '$lib/features/site/SiteHeader.svelte';
	import { initKeycloak } from '$lib/stores/auth.svelte';
	import { initLocale } from '$lib/stores/locale.svelte';
	import ChristmasBackdrop from '$lib/themes/christmas/ChristmasBackdrop.svelte';
	import ChristmasGreeting from '$lib/themes/christmas/ChristmasGreeting.svelte';
	import ChristmasLights from '$lib/themes/christmas/ChristmasLights.svelte';

	import type { LayoutData } from './$types';

	let { children, data }: { children: Snippet; data: LayoutData } = $props();

	const christmas = $derived(data.theme === 'christmas');

	$effect(() => {
		document.documentElement.dataset.theme = data.theme;
	});
	onMount(() => {
		initKeycloak();
		initLocale();
	});
</script>

<svelte:head>
	<title>{data.title}</title>
	<link rel="icon" type="image/png" href="/favicon.png" />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
	{#if christmas}
		<!-- Applied before the first paint, so that the default look does not flash. -->
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html '<script>document.documentElement.dataset.theme="christmas"</script>'}
	{/if}
</svelte:head>

{#if christmas}<ChristmasBackdrop />{/if}
<SiteHeader title={data.title} theme={data.theme} />
{#if christmas}<ChristmasLights />{/if}
<MainNav />

<main class="flex-1">
	{@render children()}
</main>

<SiteFooter>
	{#if christmas}<ChristmasGreeting />{/if}
</SiteFooter>
