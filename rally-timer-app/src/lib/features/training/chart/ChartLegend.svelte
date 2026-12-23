<script lang="ts">
	import { type DriverSelection, isShown } from '$lib/domain/training/driverSelection';
	import type { TrainingChartSeries } from '$lib/domain/training/trainingChart';

	import { seriesColorVariable } from './seriesColor';

	/** The drivers in the chart; click a name to pick who is shown. */
	let {
		series,
		selection,
		ontoggle
	}: {
		series: TrainingChartSeries[];
		selection: DriverSelection;
		ontoggle: (driverId: number) => void;
	} = $props();
</script>

<div class="flex flex-wrap gap-x-4 gap-y-1 text-sm">
	{#each series as { driver_id, driver_name }, i (driver_id)}
		{@const shown = isShown(selection, driver_id)}
		<button
			type="button"
			class="inline-flex cursor-pointer items-center gap-1.5 transition-opacity hover:opacity-70 {shown
				? ''
				: 'line-through opacity-35'}"
			aria-pressed={shown}
			onclick={() => ontoggle(driver_id)}
		>
			<span class="h-0.5 w-5" style:background-color="var({seriesColorVariable(i)})"></span>
			{driver_name}
		</button>
	{/each}
</div>
