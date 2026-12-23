<script lang="ts">
	import ClassChip from '$lib/components/ClassChip.svelte';
	import PositionBadge from '$lib/components/PositionBadge.svelte';
	import { formatMs, NO_VALUE } from '$lib/domain/common/duration';
	import type { TrainingDriverResult } from '$lib/domain/training/training';
	import { t } from '$lib/stores/locale.svelte';

	import BestLap from './BestLap.svelte';

	let { drivers }: { drivers: TrainingDriverResult[] } = $props();
</script>

<div class="overflow-x-auto">
	<table class="data-table">
		<thead>
			<tr>
				<th class="w-12">#</th>
				<th>{t.driverHeader}</th>
				<th class="text-right">{t.lapsColumn}</th>
				<th class="text-right">{t.trainingBestLap}</th>
				<th class="text-right">{t.trainingMedianLap}</th>
				<th class="text-right">{t.trainingLastLap}</th>
			</tr>
		</thead>
		<tbody>
			{#each drivers as driver, i (driver.driver_id)}
				<tr>
					<td>
						{#if driver.lap_count > 0}
							<PositionBadge position={i + 1} class="h-7 w-7 text-base" />
						{:else}{NO_VALUE}{/if}
					</td>
					<td>
						<span class="font-semibold">{driver.driver_name}</span>
						<ClassChip name={driver.class_name} class="ml-1" />
					</td>
					<td class="text-right">{driver.lap_count}</td>
					<td class="text-right text-base"><BestLap {driver} /></td>
					<td class="text-right">{formatMs(driver.median_lap_ms)}</td>
					<td class="text-right">{formatMs(driver.last_lap_ms)}</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>
