<script lang="ts">
	import { Button, Modal } from 'flowbite-svelte';

	import { t } from '$lib/stores/locale.svelte';

	let {
		open = $bindable(),
		title,
		description,
		warning = '',
		confirmLabel,
		busyLabel = confirmLabel,
		busy = false,
		color = 'red',
		onconfirm,
		oncancel = () => (open = false)
	}: {
		open: boolean;
		title: string;
		description: string;
		/** Shown in red below the description. */
		warning?: string;
		confirmLabel: string;
		busyLabel?: string;
		busy?: boolean;
		color?: 'red' | 'primary';
		/** Closing the dialog afterwards is up to the caller. */
		onconfirm: () => void;
		oncancel?: () => void;
	} = $props();
</script>

<Modal
	{title}
	bind:open={() => open, (next) => !next && open && oncancel()}
	size="sm"
	autoclose={false}
>
	<div class="space-y-4">
		<p class="text-surface-700 dark:text-surface-300">{description}</p>
		{#if warning}<p class="font-semibold text-red-600 dark:text-red-400">{warning}</p>{/if}
		<div class="modal-actions">
			<Button color="alternative" onclick={oncancel} disabled={busy}>{t.cancel}</Button>
			<Button {color} onclick={onconfirm} disabled={busy}>{busy ? busyLabel : confirmLabel}</Button>
		</div>
	</div>
</Modal>
