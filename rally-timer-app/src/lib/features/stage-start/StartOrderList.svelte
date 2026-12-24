<script lang="ts">
	import ClassChip from '$lib/components/ClassChip.svelte';
	import { t } from '$lib/stores/locale.svelte';

	import type { StageStart } from './stageStart.svelte';

	/** Everyone on the stage in start order, those who have started crossed out. */
	let { start }: { start: StageStart } = $props();

	const scheduled = $derived(start.schedule?.scheduled ?? []);
	const remaining = $derived(start.schedule?.remaining ?? []);
	const nextStartMs = $derived(start.sequence.upcoming.at(0)?.ts_ms);

	function rowClass(startMs: number): string {
		if (startMs <= start.nowMs) return 'line-through opacity-40';
		return startMs === nextStartMs
			? 'font-bold [&>td]:bg-amber-50 dark:[&>td]:bg-amber-500/15'
			: '';
	}
</script>

{#snippet row(position: number, driver: { name: string; class_name: string }, extraClass: string)}
	<tr class={extraClass}>
		<td class="time">{position}</td>
		<td>{driver.name}</td>
		<td><ClassChip name={driver.class_name} /></td>
	</tr>
{/snippet}

<section class="panel overflow-hidden">
	<div class="panel-head">
		<h2 class="panel-title text-lg">{t.startOrder}</h2>
	</div>
	<div class="max-h-[32rem] overflow-y-auto p-2">
		<table class="data-table">
			<thead>
				<tr>
					<th class="w-10">#</th>
					<th>{t.driverHeader}</th>
					<th>{t.classHeader}</th>
				</tr>
			</thead>
			<tbody>
				{#each scheduled as driver, i (driver.driver_id)}
					{@render row(i + 1, driver, rowClass(driver.ts_ms))}
				{/each}
				{#each remaining as driver, i (driver.driver_id)}
					{@render row(scheduled.length + i + 1, driver, 'opacity-70')}
				{/each}
			</tbody>
		</table>
	</div>
</section>
