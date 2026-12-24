<script lang="ts">
	import { Button, Checkbox } from 'flowbite-svelte';
	import { SvelteSet } from 'svelte/reactivity';

	import ClassChip from '$lib/components/ClassChip.svelte';
	import { sameMembers } from '$lib/domain/common/lists';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import type { RallycrossAdmin } from './rallycrossAdmin.svelte';

	/** Picks the drivers of the next heat. */
	let { rallycross, maxDrivers }: { rallycross: RallycrossAdmin; maxDrivers: number } = $props();

	const selected = new SvelteSet<number>();
	const names = $derived(
		new Map(rallycross.candidates.map(({ driver_id, driver_name }) => [driver_id, driver_name]))
	);
	// Someone who was selected can have left the event since.
	const chosen = $derived([...selected].filter((id) => names.has(id)));
	const tooMany = $derived(chosen.length > maxDrivers);
	const creating = new UserAction();

	function selectGroup(driverIds: number[]): void {
		selected.clear();
		for (const id of driverIds) selected.add(id);
	}

	function toggle(driverId: number): void {
		if (!selected.delete(driverId)) selected.add(driverId);
	}
</script>

<section class="panel panel-body">
	<h3 class="section-heading mb-3 font-semibold">{t.rxCreateNextHeat}</h3>
	{#if rallycross.suggestedGroups.length}
		<div class="mb-4">
			<p class="hint mb-2">{t.rxSuggestedGroups}</p>
			<div class="flex flex-wrap gap-2">
				{#each rallycross.suggestedGroups as group, i (group.join())}
					<Button
						size="xs"
						color={sameMembers(chosen, group) ? 'blue' : 'alternative'}
						onclick={() => selectGroup(group)}
					>
						{t.rxGroupLabel(i + 1)} ({group.map((id) => names.get(id)).join(', ')})
					</Button>
				{/each}
			</div>
		</div>
	{/if}
	<div class="mb-4">
		<p class="hint mb-2">{t.rxSelectDrivers(chosen.length, maxDrivers)}</p>
		<div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
			{#each rallycross.candidates as driver (driver.driver_id)}
				<Checkbox
					checked={selected.has(driver.driver_id)}
					onchange={() => toggle(driver.driver_id)}
				>
					<span>{driver.driver_name}</span>
					<ClassChip name={driver.class_name} class="ml-1" />
					<span class="hint ml-1 text-xs">· {t.rxHeatCount(driver.heat_count)}</span>
				</Checkbox>
			{/each}
		</div>
		{#if tooMany}
			<p class="warning-text mt-2">
				{t.rxTooManyDrivers(maxDrivers)}
			</p>
		{/if}
	</div>
	<!-- The panel gives way to the created heat, so the selection starts over by itself. -->
	<Button
		onclick={() => creating.run(() => rallycross.createHeat(chosen), t.rxCreateFailed)}
		disabled={creating.running || chosen.length === 0 || tooMany}
	>
		{creating.running ? t.creating : t.rxCreateHeat(chosen.length)}
	</Button>
</section>
