<script lang="ts">
	import { untrack } from 'svelte';
	import { Button, Modal } from 'flowbite-svelte';

	import { moveItem } from '$lib/domain/common/lists';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	type Driver = { id: number; name: string };

	/** Enters the finishing order of a heat that is not timed by a gate. */
	let {
		open = $bindable(),
		drivers,
		onsave
	}: {
		open: boolean;
		drivers: Driver[];
		onsave: (driverIds: number[]) => Promise<unknown>;
	} = $props();

	let order = $state.raw<Driver[]>([]);
	const saving = new UserAction();

	// Set when opened and not derived: the heat is refreshed while the user arranges it.
	$effect(() => {
		if (open) untrack(() => (order = drivers));
	});

	async function save(): Promise<void> {
		const driverIds = order.map((driver) => driver.id);
		if (await saving.run(() => onsave(driverIds), t.rxManualCloseFailed)) open = false;
	}
</script>

{#snippet moveButton(index: number, step: -1 | 1, label: string)}
	<button
		type="button"
		class="rounded px-1 text-xs text-surface-400 hover:bg-surface-100 hover:text-surface-700 disabled:opacity-30 dark:hover:bg-white/10"
		disabled={step === -1 ? index === 0 : index === order.length - 1}
		onclick={() => (order = moveItem(order, index, step))}
		aria-label={label}>{step === -1 ? '▲' : '▼'}</button
	>
{/snippet}

<Modal title={t.rxManualOrderTitle} bind:open size="sm" autoclose={false}>
	<div class="space-y-4">
		<p class="hint">{t.rxManualOrderHint}</p>
		<ol class="space-y-2">
			{#each order as driver, i (driver.id)}
				<li
					class="flex items-center gap-2 rounded border border-surface-200 px-3 py-2 dark:border-white/10"
				>
					<span class="time w-5 text-right text-sm font-semibold text-surface-500">{i + 1}.</span>
					<span class="flex-1 text-sm font-medium">{driver.name}</span>
					<div class="flex flex-col gap-0.5">
						{@render moveButton(i, -1, t.moveUp)}
						{@render moveButton(i, 1, t.moveDown)}
					</div>
				</li>
			{/each}
		</ol>
		<div class="modal-actions">
			<Button color="alternative" onclick={() => (open = false)}>{t.cancel}</Button>
			<Button onclick={save} disabled={saving.running || order.length === 0}>
				{saving.running ? t.rxSavingOrder : t.rxSaveOrder}
			</Button>
		</div>
	</div>
</Modal>
