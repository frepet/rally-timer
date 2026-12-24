<script lang="ts">
	import { formatDuration, formatMs } from '$lib/domain/common/duration';
	import { driverOnTrack } from '$lib/domain/relay/onTrack';
	import type { RelayStanding } from '$lib/domain/relay/race';
	import { t } from '$lib/stores/locale.svelte';

	import TeamColorDot from './TeamColorDot.svelte';

	/** What each driver of one team has done. */
	let { team }: { team: RelayStanding } = $props();

	const onTrackId = $derived(driverOnTrack(team)?.driver_id);
</script>

<section class="panel overflow-hidden">
	<div class="panel-head">
		<h3 class="panel-title flex items-center gap-2 text-lg">
			<TeamColorDot color={team.color} class="h-4 w-4" />
			{team.position}. {team.team_name}
		</h3>
		{#if team.dnf}<span class="chip chip--danger">{t.dnf}</span>{/if}
	</div>
	<div class="overflow-x-auto p-2 sm:p-3">
		<table class="data-table">
			<thead>
				<tr>
					<th>{t.driverHeader}</th>
					<th class="text-right">{t.lapsColumn}</th>
					<th class="text-right">{t.medianLapColumn}</th>
					<th class="text-right">{t.bestLapColumn}</th>
					<th class="text-right">{t.relayStints}</th>
					<th class="text-right">{t.relayDriveTime}</th>
					<th class="text-right" title={t.relayNullifiedHint}>{t.relayNullified}</th>
				</tr>
			</thead>
			<tbody>
				{#each team.drivers as driver (driver.driver_id)}
					<tr>
						<td>
							<span class="font-semibold">{driver.driver_name}</span>
							{#if driver.driver_id === onTrackId}
								<span class="chip chip--ok ml-1">
									<span class="status-dot status-dot--live"></span>{t.relayOnTrack}
								</span>
							{/if}
						</td>
						<td class="time text-right text-base">{driver.lap_count}</td>
						<td class="secondary">{formatMs(driver.median_lap_ms)}</td>
						<td class="secondary">{formatMs(driver.best_lap_ms)}</td>
						<td class="secondary">{driver.stints}</td>
						<td class="secondary">{formatDuration(driver.drive_time_ms)}</td>
						<td class="secondary">{driver.nullified_count}</td>
					</tr>
				{/each}
			</tbody>
			<tfoot>
				<tr class="border-t-2 border-surface-300 font-semibold dark:border-white/20">
					<td>{t.totalLabel}</td>
					<td class="time text-right text-base">{team.lap_count}</td>
					<td class="text-right">{formatMs(team.median_lap_ms)}</td>
					<td class="text-right">{formatMs(team.best_lap_ms)}</td>
					<td class="text-right">{t.relayChangesCount(team.driver_changes)}</td>
					<td class="text-right">{formatDuration(team.drive_time_ms)}</td>
					<td class="text-right">{team.nullified_count}</td>
				</tr>
			</tfoot>
		</table>
	</div>
</section>
