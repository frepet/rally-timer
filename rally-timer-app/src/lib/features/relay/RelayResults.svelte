<script lang="ts">
	import { formatDuration, formatMs } from '$lib/domain/common/results';
	import type { RelayRace, RelayStanding } from '$lib/domain/relay/relay';
	import { t } from '$lib/stores/locale.svelte';

	let { race, requiredLaps }: { race: RelayRace; requiredLaps: number } = $props();

	const statusLabel = $derived(
		{
			not_started: t.relayStatusNotStarted,
			running: t.relayStatusRunning,
			finished: t.relayStatusFinished,
			closed: t.relayStatusClosed
		}[race.status]
	);

	function fmtGap(s: RelayStanding): string {
		if (s.position === 1) return '—';
		if (s.gap_laps > 0) return t.relayLapsDown(s.gap_laps);
		return s.gap_ms === null ? '—' : `+${formatDuration(s.gap_ms)}`;
	}

	function onTrack(s: RelayStanding): string | null {
		if (s.finished || s.dnf || s.current_driver_id === null) return null;
		return s.drivers.find((d) => d.driver_id === s.current_driver_id)?.driver_name ?? null;
	}
</script>

<div class="space-y-6">
	<section class="panel overflow-hidden">
		<div class="panel-head">
			<h2 class="panel-title">{t.relayStandings}</h2>
			<div class="flex flex-wrap items-center gap-2">
				{#if race.flag_ms !== null && race.status === 'running'}
					<span class="chip chip--warn">🏁 {t.relayFlagOut}</span>
				{/if}
				<span class="chip {race.status === 'running' ? 'chip--ok' : ''}">
					{#if race.status === 'running'}<span class="status-dot status-dot--live"></span>{/if}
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
							<th class="text-right">{t.relayLaps}</th>
							<th class="text-right">{t.relayMedianLap}</th>
							<th class="text-right">{t.relayBestLap}</th>
							<th class="text-right">{t.relayChanges}</th>
							<th class="text-right">{t.relayDriveTime}</th>
							<th class="text-right">{t.relayTotal}</th>
							<th class="text-right">{t.relayGap}</th>
							<th class="text-right" title={t.relayNullifiedHint}>{t.relayNullified}</th>
						</tr>
					</thead>
					<tbody>
						{#each race.standings as s (s.team_id)}
							{@const driving = onTrack(s)}
							<tr class={s.dnf ? 'opacity-60' : ''}>
								<td
									><span
										class="pos h-8 w-8 text-lg {s.position <= 3 && s.lap_count > 0
											? `pos--${s.position}`
											: ''}">{s.position}</span
									></td
								>
								<td>
									<span class="flex items-center gap-2">
										<span
											class="inline-block h-3 w-3 shrink-0 rounded-full ring-1 ring-black/20 dark:ring-white/30"
											style="background-color: {s.color}"
										></span>
										<span class="font-semibold">{s.team_name}</span>
										{#if s.finished}<span class="chip chip--ok">🏁</span>{/if}
										{#if s.dnf}<span class="chip chip--danger">DNF</span>{/if}
									</span>
									{#if driving}
										<span class="text-xs text-surface-500 dark:text-surface-400"
											>{t.relayOnTrack}: {driving}</span
										>
									{/if}
								</td>
								<td class="time text-right text-2xl">{s.lap_count}</td>
								<td class="text-right text-surface-500 dark:text-surface-400"
									>{formatMs(s.median_lap_ms)}</td
								>
								<td class="text-right text-surface-500 dark:text-surface-400"
									>{formatMs(s.best_lap_ms)}</td
								>
								<td class="text-right text-surface-500 dark:text-surface-400">{s.driver_changes}</td
								>
								<td class="text-right text-surface-500 dark:text-surface-400"
									>{formatDuration(s.drive_time_ms)}</td
								>
								<td class="time text-right text-base {s.finished ? '' : 'opacity-60'}"
									>{formatDuration(s.total_ms ?? s.elapsed_ms)}</td
								>
								<td class="text-right text-surface-500 dark:text-surface-400">{fmtGap(s)}</td>
								<td class="text-right text-surface-500 dark:text-surface-400"
									>{s.nullified_count}</td
								>
							</tr>
						{/each}
					</tbody>
				</table>
			{:else}
				<p class="empty dark:text-surface-400">{t.relayWaiting}</p>
			{/if}
		</div>
	</section>

	<div class="grid gap-6">
		{#each race.standings as s (s.team_id)}
			<section class="panel overflow-hidden">
				<div class="panel-head">
					<h3 class="panel-title flex items-center gap-2 text-lg">
						<span
							class="inline-block h-4 w-4 shrink-0 rounded-full ring-1 ring-black/20 dark:ring-white/30"
							style="background-color: {s.color}"
						></span>
						{s.position}. {s.team_name}
					</h3>
					{#if s.dnf}<span class="chip chip--danger">DNF</span>{/if}
				</div>
				<div class="overflow-x-auto p-2 sm:p-3">
					<table class="data-table">
						<thead>
							<tr>
								<th>{t.relayDriverColumn}</th>
								<th class="text-right">{t.relayLaps}</th>
								<th class="text-right">{t.relayMedianLap}</th>
								<th class="text-right">{t.relayBestLap}</th>
								<th class="text-right">{t.relayStints}</th>
								<th class="text-right">{t.relayDriveTime}</th>
								<th class="text-right" title={t.relayNullifiedHint}>{t.relayNullified}</th>
							</tr>
						</thead>
						<tbody>
							{#each s.drivers as d (d.driver_id)}
								<tr>
									<td>
										<span class="font-semibold">{d.driver_name}</span>
										{#if d.driver_id === s.current_driver_id && onTrack(s)}
											<span class="chip chip--ok ml-1">
												<span class="status-dot status-dot--live"></span>{t.relayOnTrack}
											</span>
										{/if}
									</td>
									<td class="time text-right text-base">{d.lap_count}</td>
									<td class="text-right text-surface-500 dark:text-surface-400"
										>{formatMs(d.median_lap_ms)}</td
									>
									<td class="text-right text-surface-500 dark:text-surface-400"
										>{formatMs(d.best_lap_ms)}</td
									>
									<td class="text-right text-surface-500 dark:text-surface-400">{d.stints}</td>
									<td class="text-right text-surface-500 dark:text-surface-400"
										>{formatDuration(d.drive_time_ms)}</td
									>
									<td class="text-right text-surface-500 dark:text-surface-400"
										>{d.nullified_count}</td
									>
								</tr>
							{/each}
							<tr class="border-t-2 border-surface-300 font-semibold dark:border-white/20">
								<td>{t.relayTotal}</td>
								<td class="time text-right text-base">{s.lap_count}</td>
								<td class="text-right">{formatMs(s.median_lap_ms)}</td>
								<td class="text-right">{formatMs(s.best_lap_ms)}</td>
								<td class="text-right">{t.relayChangesCount(s.driver_changes)}</td>
								<td class="text-right">{formatDuration(s.drive_time_ms)}</td>
								<td class="text-right">{s.nullified_count}</td>
							</tr>
						</tbody>
					</table>
				</div>
			</section>
		{/each}
	</div>
</div>
