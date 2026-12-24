<script lang="ts">
	import { formatMs, NO_VALUE } from '$lib/domain/common/duration';
	import type { RxHeatDisplay } from '$lib/domain/rallycross/display';
	import RatingDelta from '$lib/features/ratings/RatingDelta.svelte';
	import { t } from '$lib/stores/locale.svelte';

	import { gapText, timeAndLaps } from './gapText';
	import HeatDriverCell from './HeatDriverCell.svelte';

	/** The results of one heat that is over. */
	let { heat, showRatings }: { heat: RxHeatDisplay; showRatings: boolean } = $props();

	// Heats closed by hand have no times, and older submissions no gaps.
	const timed = $derived(heat.entries.some((entry) => entry.total_ms !== null));
	const hasGaps = $derived(timed && heat.entries.some((entry) => entry.delta_ms !== null));
</script>

<section class="panel overflow-hidden">
	<div class="panel-head">
		<h3 class="panel-title text-lg">{t.rxHeatLabel(heat.number)}</h3>
		<span class="chip">{t.rxStatusDone}</span>
	</div>
	<div class="overflow-x-auto p-2 sm:p-3">
		<table class="data-table">
			<thead>
				<tr>
					<th class="w-10">#</th>
					<th>{t.driverHeader}</th>
					{#if timed}
						<th class="text-right">{t.bestLapColumn}</th>
						<th class="text-right">{t.medianLapColumn}</th>
						<th class="text-right">{t.totalLabel}</th>
					{/if}
					{#if hasGaps}<th class="text-right">{t.rxDeltaColumn}</th>{/if}
					{#if showRatings}<th class="text-right">{t.ratingDeltaLabel}</th>{/if}
				</tr>
			</thead>
			<tbody>
				{#each heat.entries as entry (entry.driver_uuid ?? entry.driver_name)}
					<tr class={{ 'opacity-60': entry.dnf }}>
						<td class="time text-base">
							{entry.dnf && entry.lap_count === null ? NO_VALUE : entry.position}
						</td>
						<HeatDriverCell driver={entry} />
						{#if timed}
							<td class="secondary">{formatMs(entry.best_lap_ms)}</td>
							<td class="secondary">{formatMs(entry.median_lap_ms)}</td>
							<td class={['time text-right text-base', { 'opacity-60': entry.laps_down }]}>
								{timeAndLaps(entry.total_ms, entry.lap_count)}
							</td>
						{/if}
						{#if hasGaps}<td class="secondary">{gapText(entry)}</td>{/if}
						{#if showRatings}
							<td class="time text-right text-base"><RatingDelta delta={entry.rating_delta} /></td>
						{/if}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>
