<script lang="ts">
	import { MoonSolid, SunSolid } from 'flowbite-svelte-icons';

	import { t } from '$lib/stores/locale.svelte';
	import { isDarkMode, setDarkMode } from '$lib/ui/darkMode.svelte';
</script>

<!-- CSS picks the icon, as the server does not know which one is right. -->
<button
	onclick={() => setDarkMode(!isDarkMode())}
	type="button"
	aria-label={t.toggleDarkMode}
	class="rounded-lg p-2 text-sm text-surface-500 hover:bg-surface-100 hover:text-surface-900 focus:ring-2 focus:ring-surface-200 focus:outline-none dark:text-surface-400 dark:hover:bg-white/10 dark:hover:text-white dark:focus:ring-white/10"
>
	<SunSolid size="md" class="hidden dark:block" />
	<MoonSolid size="md" class="dark:hidden" />
</button>
