<script lang="ts">
	import {
		buildTrackDevelopment,
		TRACK_DEVELOPMENT_FASTEST_LAPS,
		TRACK_DEVELOPMENT_INTERVAL_MS,
		type TrackDevelopmentInterval
	} from '$lib/domain/training/trackDevelopment';
	import type { ChartRange } from '$lib/domain/training/chartRange';
	import type { TrainingChartSeries } from '$lib/domain/training/trainingChart';
	import { MINUTE_MS } from '$lib/domain/common/duration';
	import { t } from '$lib/stores/locale.svelte';

	import TrackDevelopmentStrip from './TrackDevelopmentStrip.svelte';

	/** When the track was fast: one strip for everyone together, and one for each driver. */
	let {
		series,
		overall,
		range
	}: {
		series: TrainingChartSeries[];
		/** Never empty. */
		overall: TrackDevelopmentInterval[];
		/** The time range the strips cover. */
		range: ChartRange;
	} = $props();

	const description = $derived(
		t.trainingTrackDevelopmentDescription(
			TRACK_DEVELOPMENT_FASTEST_LAPS,
			TRACK_DEVELOPMENT_INTERVAL_MS / MINUTE_MS
		)
	);
	const fullRange = $derived({
		startTimestamp: overall[0].start_timestamp,
		endTimestamp: overall[overall.length - 1].end_timestamp
	});
</script>

<div class="space-y-1.5 pt-1">
	<div class="flex flex-wrap items-baseline justify-between gap-x-3">
		<h3 class="text-sm font-semibold">{t.trainingTrackDevelopment}</h3>
		<p class="hint text-xs">{description}</p>
	</div>
	<TrackDevelopmentStrip name={t.trainingTrackOverall} {description} intervals={overall} {range} />
	{#each series as { driver_id, driver_name, all_points } (driver_id)}
		<TrackDevelopmentStrip
			name={driver_name}
			{description}
			intervals={buildTrackDevelopment(all_points, fullRange)}
			{range}
		/>
	{/each}
	<div class="hint flex items-center justify-end gap-2 text-xs">
		<span>{t.trainingTrackFaster}</span>
		<span class="h-1.5 w-20 rounded-full bg-gradient-to-r from-green-600 to-red-600"></span>
		<span>{t.trainingTrackSlower}</span>
	</div>
</div>
