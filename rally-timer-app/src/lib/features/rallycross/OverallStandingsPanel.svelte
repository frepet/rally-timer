<script lang="ts">
	import PositionBadge from '$lib/components/PositionBadge.svelte';
	import { formatMs } from '$lib/domain/common/duration';
	import type { RxStandingDisplay } from '$lib/domain/rallycross/display';
	import RatingDelta from '$lib/features/ratings/RatingDelta.svelte';
	import { t } from '$lib/stores/locale.svelte';

	import { bestTotalGapText, timeAndLaps } from './gapText';
	import HeatDriverCell from './HeatDriverCell.svelte';

	/** Points over all heats. */
	let { standings, showRatings }: { standings: RxStandingDisplay[]; showRatings: boolean } =
		$props();
</script>

<section class="panel overflow-hidden">
	<div class="panel-head">
		<h2 class="panel-title">{t.rxOverallStandings}</h2>
	</div>
	<div class="overflow-x-auto p-2 sm:p-3">
		<table class="data-table">
			<thead>
				<tr>
					<th class="w-12">#</th>
					<th>{t.driverHeader}</th>
					<th class="text-right">{t.pointsHeader}</th>
					<th class="text-right">{t.bestLapColumn}</th>
					<th class="text-right">{t.medianLapColumn}</th>
					<th class="text-right">{t.rxBestTime}</th>
					<th class="text-right">{t.rxDeltaColumn}</th>
					{#if showRatings}<th class="text-right">{t.ratingLabel}</th>{/if}
				</tr>
			</thead>
			<tbody>
				{#each standings as standing, i (standing.driver_uuid ?? standing.driver_name)}
					<tr class={{ 'opacity-50': !standing.finished }}>
						<td><PositionBadge position={i + 1} class="h-8 w-8 text-lg" /></td>
						<HeatDriverCell driver={standing} />
						<td class="time text-right text-2xl">{standing.total_points}</td>
						<td class="secondary">{formatMs(standing.best_lap_ms)}</td>
						<td class="secondary">{formatMs(standing.median_lap_ms)}</td>
						<td class={['secondary', { 'opacity-60': !standing.best_total_full_distance }]}>
							{timeAndLaps(standing.best_total_ms, standing.best_total_laps)}
						</td>
						<td class="secondary">{bestTotalGapText(standing)}</td>
						{#if showRatings}
							<td class="time text-right">
								{#if standing.rating !== null}
									{standing.rating}
									<span class="ml-1 text-sm">
										<RatingDelta delta={standing.rating_delta} parentheses />
									</span>
								{/if}
							</td>
						{/if}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>
