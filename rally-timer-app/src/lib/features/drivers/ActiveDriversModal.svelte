<script lang="ts">
	import { Input, Modal, Toggle } from 'flowbite-svelte';

	import { filterDrivers } from '$lib/domain/events/participants';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import type { EventDrivers } from './eventDrivers.svelte';

	/** Chooses who takes part in an event. */
	let {
		open = $bindable(),
		drivers,
		onchanged
	}: {
		open: boolean;
		drivers: EventDrivers;
		/** Runs after someone was added or removed. */
		onchanged?: () => Promise<unknown>;
	} = $props();

	let search = $state('');
	const found = $derived(filterDrivers(drivers.all, search));
	const change = new UserAction();

	// Another admin may have changed the list since the page was opened.
	$effect(() => {
		if (open) change.run(() => drivers.load());
	});

	async function setActive(id: number, active: boolean): Promise<void> {
		await change.run(async () => {
			await drivers.setActive(id, active);
			await onchanged?.();
		});
	}
</script>

<Modal title={t.activeDriversModal} bind:open size="md" autoclose={false}>
	<div class="mb-3">
		<Input size="sm" placeholder={t.searchDriversPlaceholder} bind:value={search} />
	</div>
	<ul class="max-h-96 space-y-2 overflow-y-auto">
		{#each found as driver (driver.id)}
			<li class="flex items-center justify-between gap-2 rounded border p-2">
				<span>{driver.name}{driver.class_name ? ` — ${driver.class_name}` : ''}</span>
				<Toggle
					checked={driver.active}
					disabled={change.running}
					onchange={() => setActive(driver.id, !driver.active)}
					size="small"
				/>
			</li>
		{:else}
			<li class="text-surface-500 dark:text-surface-400">
				{search ? t.noMatches : t.noDrivers}
			</li>
		{/each}
	</ul>
	<div class="mt-4 border-t pt-3">
		<a href="/drivers" class="link text-sm">{t.manageAddDrivers}</a>
	</div>
</Modal>
