<script lang="ts">
	import { formatMs } from '$lib/domain/common/duration';
	import type { RxLiveHeatDisplay } from '$lib/domain/rallycross/display';
	import { t } from '$lib/stores/locale.svelte';

	import { gapText } from './gapText';
	import HeatDriverCell from './HeatDriverCell.svelte';

	/** The heat being driven right now. */
	let { heat }: { heat: RxLiveHeatDisplay } = $props();
</script>

<section class="panel overflow-hidden">
	<div class="panel-head">
		<h3 class="panel-title text-lg">{t.rxHeatLabel(heat.number)}</h3>
		<span class="chip chip--ok">
			<span class="status-dot status-dot--live"></span>
			{t.rxStatusInProgress}
		</span>
	</div>
	<div class="overflow-x-auto p-2 sm:p-3">
		{#if heat.entries.length}
			<table class="data-table">
				<thead>
					<tr>
						<th class="w-10">#</th>
						<th>{t.driverHeader}</th>
						<th class="text-right">{t.lapsColumn}</th>
						<th class="text-right">{t.bestLapColumn}</th>
						<th class="text-right">{t.medianLapColumn}</th>
						<th class="text-right">{t.totalLabel}</th>
						<th class="text-right">{t.rxDeltaColumn}</th>
					</tr>
				</thead>
				<tbody>
					{#each heat.entries as entry (entry.driver_uuid ?? entry.driver_name)}
						<tr class={{ 'opacity-60': entry.dnf }}>
							<td class="time text-base">{entry.position}</td>
							<HeatDriverCell driver={entry} />
							<td class="time text-right text-base">
								{entry.lap_count ?? 0}/{heat.required_laps}
							</td>
							<td class="secondary">{formatMs(entry.best_lap_ms)}</td>
							<td class="secondary">{formatMs(entry.median_lap_ms)}</td>
							<td class="time text-right text-base">{formatMs(entry.total_ms)}</td>
							<td class="secondary">{gapText(entry)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{:else}
			<p class="empty">{t.rxWaitingForDrivers}</p>
		{/if}
	</div>
</section>
