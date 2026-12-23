<script lang="ts">
	import { Button, Input } from 'flowbite-svelte';
	import { EditOutline } from 'flowbite-svelte-icons';
	import type { Snippet } from 'svelte';

	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	let {
		name,
		inputLabel,
		editLabel,
		editable = true,
		disabled = false,
		disabledTitle = editLabel,
		iconSize = 'md',
		onsave,
		children
	}: {
		name: string;
		inputLabel: string;
		editLabel: string;
		/** Without it only the name is shown. */
		editable?: boolean;
		disabled?: boolean;
		/** Tells why editing is disabled. */
		disabledTitle?: string;
		iconSize?: 'sm' | 'md';
		onsave: (name: string) => Promise<unknown>;
		/** How the name looks when it is not being edited. */
		children: Snippet;
	} = $props();

	const action = new UserAction();
	let editing = $state(false);
	let draft = $state('');

	function start(): void {
		draft = name;
		editing = true;
	}

	async function save(): Promise<void> {
		const wanted = draft.trim();
		if (!wanted) return;
		if (wanted === name || (await action.run(() => onsave(wanted), t.saveFailed))) editing = false;
	}

	function onkeydown(e: KeyboardEvent): void {
		if (e.key === 'Enter') save();
		if (e.key === 'Escape') editing = false;
	}
</script>

{#if editing}
	<div class="flex w-full max-w-lg min-w-0 flex-1 flex-wrap items-center gap-2">
		<div class="min-w-0 flex-1">
			<Input
				aria-label={inputLabel}
				bind:value={draft}
				{onkeydown}
				disabled={action.running}
				autofocus
			/>
		</div>
		<Button size="sm" onclick={save} disabled={action.running || !draft.trim()}>{t.save}</Button>
		<Button
			size="sm"
			color="alternative"
			onclick={() => (editing = false)}
			disabled={action.running}>{t.cancel}</Button
		>
	</div>
{:else}
	<div class="flex min-w-0 items-center gap-2">
		{@render children()}
		{#if editable}
			<button
				type="button"
				class="shrink-0 rounded p-1 text-surface-400 hover:bg-surface-100 hover:text-surface-800 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent dark:hover:bg-white/10 dark:hover:text-surface-100"
				onclick={start}
				{disabled}
				aria-label={editLabel}
				title={disabled ? disabledTitle : editLabel}
			>
				<EditOutline size={iconSize} />
			</button>
		{/if}
	</div>
{/if}
