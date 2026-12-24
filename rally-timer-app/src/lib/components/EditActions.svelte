<script lang="ts">
	import { Button } from 'flowbite-svelte';
	import { TrashBinOutline } from 'flowbite-svelte-icons';

	import { t } from '$lib/stores/locale.svelte';

	/** The buttons of a table row that is edited in place. */
	let {
		editing,
		busy = false,
		onedit,
		ondelete,
		onsave,
		oncancel
	}: {
		editing: boolean;
		busy?: boolean;
		onedit: () => void;
		ondelete: () => void;
		onsave: () => void;
		oncancel: () => void;
	} = $props();
</script>

<div class="flex justify-end gap-2">
	{#if editing}
		<Button size="xs" onclick={onsave} disabled={busy}>{t.save}</Button>
		<Button size="xs" color="light" onclick={oncancel}>{t.cancel}</Button>
	{:else}
		<Button size="xs" color="alternative" onclick={onedit}>{t.edit}</Button>
		<Button size="xs" color="red" onclick={ondelete} disabled={busy} aria-label={t.delete}>
			<TrashBinOutline size="xs" />
		</Button>
	{/if}
</div>
