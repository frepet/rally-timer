<script lang="ts">
	import { TrashBinOutline } from 'flowbite-svelte-icons';

	import { t } from '$lib/stores/locale.svelte';

	/** A small bin that deletes the row it stands in. */
	let {
		label = t.delete,
		size = 'xs',
		disabled = false,
		onclick
	}: {
		label?: string;
		size?: 'xs' | 'sm';
		disabled?: boolean;
		onclick: () => void;
	} = $props();
</script>

<button
	type="button"
	class="rounded p-1 text-surface-400 hover:bg-surface-100 hover:text-red-500 disabled:opacity-30 dark:hover:bg-white/10 dark:hover:text-red-400"
	{onclick}
	{disabled}
	aria-label={label}
	title={label}
>
	<TrashBinOutline {size} />
</button>
