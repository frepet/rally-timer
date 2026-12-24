<script lang="ts">
	import { sum } from '$lib/domain/common/stats';
	import {
		type DriverSelection,
		isShown,
		togglePicked
	} from '$lib/domain/training/driverSelection';
	import type { TrainingDriverResult } from '$lib/domain/training/training';
	import { buildTrainingChartSeries } from '$lib/domain/training/trainingChart';
	import { t } from '$lib/stores/locale.svelte';

	import ChartLegend from './ChartLegend.svelte';
	import LapChartCanvas from './LapChartCanvas.svelte';
	import SlowLapFilter from './SlowLapFilter.svelte';

	/** Lap times and race pace over the day, and how the track's speed developed. */
	let { drivers }: { drivers: TrainingDriverResult[] } = $props();

	const DEFAULT_SLOWER_PERCENT = 50;

	let maxSlowerPercent = $state<number | null>(DEFAULT_SLOWER_PERCENT);
	let selection = $state.raw<DriverSelection>([]);
	const series = $derived(buildTrainingChartSeries(drivers, maxSlowerPercent));
	const hiddenLaps = $derived(
		sum(
			series
				.filter((driver) => isShown(selection, driver.driver_id))
				.map((driver) => driver.excluded_count)
		)
	);
</script>

{#if series.length}
	<section class="panel">
		<div class="panel-head">
			<div>
				<h2 class="panel-title">{t.trainingChartTitle}</h2>
				<p class="hint mt-1">{t.trainingChartSubtitle}</p>
			</div>
			<SlowLapFilter
				defaultPercent={DEFAULT_SLOWER_PERCENT}
				onchange={(percent) => (maxSlowerPercent = percent)}
			/>
		</div>
		<div class="panel-body space-y-3">
			<ChartLegend
				{series}
				{selection}
				ontoggle={(id) => (selection = togglePicked(selection, id))}
			/>
			{#if hiddenLaps > 0}<p class="hint text-xs">{t.trainingChartExcluded(hiddenLaps)}</p>{/if}
			<LapChartCanvas {series} {selection} />
		</div>
	</section>
{/if}
