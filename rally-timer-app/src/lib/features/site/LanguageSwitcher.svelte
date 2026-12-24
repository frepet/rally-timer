<script lang="ts">
	import { getLocale, type Locale, setLocale } from '$lib/stores/locale.svelte';

	/** Each language is called what its speakers call it, whichever one is in use. */
	const LANGUAGES: { locale: Locale; name: string; flag: string }[] = [
		{ locale: 'sv', name: 'Svenska', flag: '🇸🇪' },
		{ locale: 'en', name: 'English', flag: '🇬🇧' }
	];
</script>

<div class="flex gap-0.5 rounded-lg bg-surface-100 p-0.5 dark:bg-white/5">
	{#each LANGUAGES as { locale, name, flag } (locale)}
		{@const selected = getLocale() === locale}
		<button
			type="button"
			onclick={() => setLocale(locale)}
			class="rounded-md px-1.5 py-1 text-sm leading-none transition {selected
				? 'bg-white opacity-100 shadow-sm dark:bg-surface-700'
				: 'opacity-40 hover:opacity-80'}"
			aria-label={name}
			aria-pressed={selected}
		>
			{flag}
		</button>
	{/each}
</div>
