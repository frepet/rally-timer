<script lang="ts">
	import PositionBadge from '$lib/components/PositionBadge.svelte';
	import { formatDuration, formatMs, NO_VALUE } from '$lib/domain/common/duration';
	import { driverOnTrack } from '$lib/domain/relay/onTrack';
	import type { RelayRace, RelayStanding } from '$lib/domain/relay/race';
	import { t } from '$lib/stores/locale.svelte';

	import TeamColorDot from './TeamColorDot.svelte';

	let { race, requiredLaps }: { race: RelayRace; requiredLaps: number } = $props();

	const running = $derived(race.status === 'running');
	const statusLabel = $derived(
		{
			not_started: t.relayStatusNotStarted,
			running: t.relayStatusRunning,
			finished: t.relayStatusFinished,
			closed: t.relayStatusClosed
		}[race.status]
	);

	function gapText(team: RelayStanding): string {
		if (team.gap_laps > 0) return t.lapsDown(team.gap_laps);
		if (team.position === 1 || team.gap_ms === null) return NO_VALUE;
		return `+${formatDuration(team.gap_ms)}`;
	}
</script>

<section class="panel overflow-hidden">
	<div class="panel-head">
		<h2 class="panel-title">{t.relayStandings}</h2>
		<div class="flex flex-wrap items-center gap-2">
			{#if running && race.flag_ms !== null}
				<span class="chip chip--warn">🏁 {t.relayFlagOut}</span>
			{/if}
			<span class="chip {running ? 'chip--ok' : ''}">
				{#if running}<span class="status-dot status-dot--live"></span>{/if}
				{statusLabel}
			</span>
			<span class="chip">{t.relayRequired(requiredLaps)}</span>
		</div>
	</div>
	<div class="overflow-x-auto p-2 sm:p-3">
		{#if race.standings.length}
			<table class="data-table">
				<thead>
					<tr>
						<th class="w-12">#</th>
						<th>{t.relayTeamColumn}</th>
						<th class="text-right">{t.lapsColumn}</th>
						<th class="text-right">{t.medianLapColumn}</th>
						<th class="text-right">{t.bestLapColumn}</th>
						<th class="text-right">{t.relayChanges}</th>
						<th class="text-right">{t.relayDriveTime}</th>
						<th class="text-right">{t.totalLabel}</th>
						<th class="text-right">{t.relayGap}</th>
						<th class="text-right" title={t.relayNullifiedHint}>{t.relayNullified}</th>
					</tr>
				</thead>
				<tbody>
					{#each race.standings as team (team.team_id)}
						{@const driver = driverOnTrack(team)}
						<tr class={{ 'opacity-60': team.dnf }}>
							<td>
								<PositionBadge
									position={team.position}
									podium={team.lap_count > 0}
									class="h-8 w-8 text-lg"
								/>
							</td>
							<td>
								<span class="flex items-center gap-2">
									<TeamColorDot color={team.color} />
									<span class="font-semibold">{team.team_name}</span>
									{#if team.finished}<span class="chip chip--ok">🏁</span>{/if}
									{#if team.dnf}<span class="chip chip--danger">{t.dnf}</span>{/if}
								</span>
								{#if driver}
									<span class="hint text-xs">{t.relayOnTrack}: {driver.driver_name}</span>
								{/if}
							</td>
							<td class="time text-right text-2xl">{team.lap_count}</td>
							<td class="secondary">{formatMs(team.median_lap_ms)}</td>
							<td class="secondary">{formatMs(team.best_lap_ms)}</td>
							<td class="secondary">{team.driver_changes}</td>
							<td class="secondary">{formatDuration(team.drive_time_ms)}</td>
							<td class="time text-right text-base {team.finished ? '' : 'opacity-60'}">
								{formatDuration(team.total_ms ?? team.elapsed_ms)}
							</td>
							<td class="secondary">{gapText(team)}</td>
							<td class="secondary">{team.nullified_count}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		{:else}
			<p class="empty">{t.relayWaiting}</p>
		{/if}
	</div>
</section>
