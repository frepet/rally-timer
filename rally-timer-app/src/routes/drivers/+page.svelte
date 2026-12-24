<script lang="ts">
	import { latestAnswer } from '$lib/api/latestAnswer';
	import { startPolling } from '$lib/api/polling';
	import ClassTabs from '$lib/components/ClassTabs.svelte';
	import type { DriverClass } from '$lib/contracts/classes';
	import type { Driver } from '$lib/contracts/drivers';
	import type { Gate } from '$lib/contracts/gates';
	import { groupDriversByClass } from '$lib/domain/drivers/driverLists';
	import { fetchClasses } from '$lib/features/classes/classActions';
	import AddDriverForm from '$lib/features/drivers/AddDriverForm.svelte';
	import { fetchDrivers } from '$lib/features/drivers/driverActions';
	import DriverTable from '$lib/features/drivers/DriverTable.svelte';
	import { fetchGates } from '$lib/features/gates/gateActions';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import type { PageData } from './$types';

	/** All drivers and their ratings; admins also add and change them here. */
	let { data }: { data: PageData } = $props();

	let drivers = $derived<Driver[]>(data.drivers);
	let classes = $state.raw<DriverClass[]>([]);
	let gates = $state.raw<Gate[]>([]);
	const loading = new UserAction();
	const groups = $derived(groupDriversByClass(drivers));

	const loadDrivers = latestAnswer(fetchDrivers, (answer) => (drivers = answer));

	$effect(() => startPolling(loadDrivers));
	$effect(() => {
		if (auth.isAdmin) return startPolling(async () => (gates = await fetchGates()));
	});
	$effect(() => {
		if (auth.isAdmin) loading.run(async () => (classes = await fetchClasses()));
	});
</script>

<div class="page">
	{#if auth.isAdmin}
		<AddDriverForm {classes} {gates} onadded={loadDrivers} />
	{/if}
	<section class="panel panel-body">
		<h1 class="panel-title mb-2">{t.driversHeading}</h1>
		{#if groups.length}
			<ClassTabs {groups}>
				{#snippet children(group)}
					<DriverTable drivers={group.drivers} {classes} onchanged={loadDrivers} />
				{/snippet}
			</ClassTabs>
		{:else}
			<p class="hint">{t.noDrivers}</p>
		{/if}
	</section>
</div>
