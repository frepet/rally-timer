<script lang="ts">
	import { invalidate } from '$app/navigation';

	import { api } from '$lib/api/apiClient';
	import { t } from '$lib/stores/locale.svelte';
	import type { SiteTheme } from '$lib/themes/siteTheme';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import { SITE_DATA } from './siteData';

	/** Turns the Christmas look on or off for everyone. */
	let { theme }: { theme: SiteTheme } = $props();

	const change = new UserAction();
	const on = $derived(theme === 'christmas');
	const label = $derived(on ? t.christmasThemeOff : t.christmasThemeOn);

	function toggle(): void {
		const next: SiteTheme = on ? 'default' : 'christmas';
		change.run(async () => {
			await api.put('/api/settings/theme', { theme: next });
			await invalidate(SITE_DATA);
		}, t.saveFailed);
	}
</script>

<button
	onclick={toggle}
	type="button"
	disabled={change.running}
	aria-pressed={on}
	aria-label={label}
	title={label}
	class="rounded-lg p-2 text-sm transition hover:bg-surface-100 focus:ring-2 focus:ring-surface-200 focus:outline-none disabled:opacity-50 dark:hover:bg-white/10 dark:focus:ring-white/10 {on
		? 'text-secondary-600 dark:text-secondary-400'
		: 'text-surface-500 hover:text-surface-900 dark:text-surface-400 dark:hover:text-white'}"
>
	<!-- Spruce tree -->
	<svg class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
		<path d="M10 1l3.5 5H11.8l3.7 5h-2l3.5 5H11v3H9v-3H3l3.5-5h-2l3.7-5H6.5z" />
		{#if on}
			<circle cx="10" cy="1.6" r="1.6" fill="#f5c518" />
			<circle cx="8" cy="9" r="1" fill="#c8102e" />
			<circle cx="12.5" cy="13" r="1" fill="#c8102e" />
		{/if}
	</svg>
</button>
