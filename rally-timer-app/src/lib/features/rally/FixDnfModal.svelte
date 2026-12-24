<script lang="ts">
	import { untrack } from 'svelte';
	import { Button, Modal } from 'flowbite-svelte';
	import { SvelteMap } from 'svelte/reactivity';

	import { formatMs } from '$lib/domain/common/duration';
	import type { DnfEntry } from '$lib/domain/rally/dnfEntries';
	import { t } from '$lib/stores/locale.svelte';
	import { failureText } from '$lib/ui/userAction.svelte';

	import type { RallyAdmin } from './rallyAdmin.svelte';

	type FixStatus = { state: 'fixing' } | { state: 'done' | 'failed'; text: string };

	/** Gives drivers whose finish the gate missed an estimated time. */
	let { open = $bindable(), rally }: { open: boolean; rally: RallyAdmin } = $props();

	// A fixed DNF is no longer one, so the list is kept as it was when opened.
	let entries = $state.raw<DnfEntry[]>([]);
	const statuses = new SvelteMap<DnfEntry, FixStatus>();

	$effect(() => {
		if (!open) return;
		untrack(() => {
			statuses.clear();
			entries = rally.dnfs;
		});
	});

	// Like a UserAction, but with a status per row, so that several can be fixed at once.
	async function fix(entry: DnfEntry): Promise<void> {
		statuses.set(entry, { state: 'fixing' });
		try {
			const estimatedMs = await rally.fixDnf(entry);
			statuses.set(entry, { state: 'done', text: `✓ ${formatMs(estimatedMs)}` });
		} catch (e) {
			statuses.set(entry, { state: 'failed', text: failureText(t.fixDnfFailed, e) });
		}
	}
</script>

<Modal title={t.fixDnfModal} bind:open size="sm" autoclose={false}>
	<ul class="space-y-3">
		{#each entries as entry (entry)}
			{@const status = statuses.get(entry)}
			<li
				class="flex items-center justify-between gap-3 rounded border border-surface-200 px-3 py-2 dark:border-white/10"
			>
				<div class="flex flex-wrap items-baseline gap-x-2">
					<span class="font-medium text-surface-900 dark:text-white">{entry.driver_name}</span>
					<span class="hint">{entry.stage_name}</span>
					{#if status?.state === 'done'}
						<span class="text-sm text-green-600 dark:text-green-400">{status.text}</span>
					{:else if status?.state === 'failed'}
						<span class="text-sm text-red-600 dark:text-red-400">{status.text}</span>
					{/if}
				</div>
				<Button
					size="xs"
					disabled={status?.state === 'fixing' || status?.state === 'done'}
					onclick={() => fix(entry)}
				>
					{status?.state === 'fixing' ? t.fixDnfFixing : t.fixDnfApply}
				</Button>
			</li>
		{:else}
			<li class="hint">{t.fixDnfNoDnfs}</li>
		{/each}
	</ul>
	{#snippet footer()}
		<Button color="alternative" onclick={() => (open = false)}>{t.close}</Button>
	{/snippet}
</Modal>
