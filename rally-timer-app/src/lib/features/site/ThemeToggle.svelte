<script lang="ts">
	import { kcFetch } from '$lib/api/kcFetch';
	import { t } from '$lib/stores/locale.svelte';
	import type { SiteTheme } from '$lib/themes/siteTheme';

	// Admin-only switch for the site-wide seasonal theme (stored in settings).
	let { theme, onchange }: { theme: SiteTheme; onchange: (theme: SiteTheme) => void } = $props();

	let saving = $state(false);
	const on = $derived(theme === 'christmas');

	async function toggle() {
		const next: SiteTheme = on ? 'default' : 'christmas';
		saving = true;
		try {
			const res = await kcFetch('/api/settings/theme', {
				method: 'PUT',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ theme: next })
			});
			if (!res.ok) throw new Error(await res.text());
			onchange(next);
		} catch (e) {
			console.error('Theme change failed', e);
		} finally {
			saving = false;
		}
	}
</script>

<button
	onclick={toggle}
	type="button"
	disabled={saving}
	aria-pressed={on}
	aria-label={on ? t.christmasThemeOff : t.christmasThemeOn}
	title={on ? t.christmasThemeOff : t.christmasThemeOn}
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
