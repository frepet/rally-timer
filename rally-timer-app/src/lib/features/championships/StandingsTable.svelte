<script lang="ts">
	import PositionBadge from '$lib/components/PositionBadge.svelte';
	import type { ChampionshipEvent } from '$lib/domain/championships/championshipEvents';
	import type { DriverStanding } from '$lib/domain/championships/standings';
	import { t } from '$lib/stores/locale.svelte';

	/** The points of one class: in total, and for every round. */
	let { standings, rounds }: { standings: DriverStanding[]; rounds: ChampionshipEvent[] } =
		$props();
</script>

<section class="panel overflow-x-auto p-2 sm:p-4">
	<table class="data-table min-w-[32rem] table-fixed">
		<colgroup>
			<col class="w-14" />
			<col class="w-40" />
			<col class="w-18" />
			{#each rounds as round (round.id)}
				<col class="w-14" />
				<col class="w-14" />
			{/each}
			<col />
		</colgroup>
		<thead>
			<tr>
				<th rowspan={2} class="align-bottom">#</th>
				<th rowspan={2} class="align-bottom">{t.driverHeader}</th>
				<th rowspan={2} class="align-bottom">{t.pointsHeader}</th>
				{#each rounds as round (round.id)}
					<th colspan={2} class="round">{round.name}</th>
				{/each}
				<th rowspan={2}></th>
			</tr>
			<tr>
				{#each rounds as round (round.id)}
					<th class="points">{t.pointsHeader}</th>
					<th class="position">{t.positionHeader}</th>
				{/each}
			</tr>
		</thead>
		<tbody>
			{#each standings as standing, i (standing.driver_uuid)}
				<tr>
					<td><PositionBadge position={i + 1} class="h-8 w-8 text-lg" /></td>
					<td class="truncate font-semibold">{standing.driver_name}</td>
					<td class="time text-right text-2xl">{standing.total_points}</td>
					{#each rounds as round (round.id)}
						{@const result = standing.rally_points.find(({ rally_id }) => rally_id === round.id)}
						<td class="points">{result?.points}</td>
						<td class="position text-xs">{result ? `P${result.position}` : ''}</td>
					{/each}
					<td></td>
				</tr>
			{/each}
		</tbody>
	</table>
</section>

<style>
	/* The two columns of a round stand close together around their middle. */
	.points {
		padding-inline: 0.25rem;
		text-align: right;
		white-space: nowrap;
	}
	.position {
		padding-inline: 0.25rem;
		white-space: nowrap;
	}
	td.position {
		color: var(--color-surface-400);
	}
	.round {
		text-align: center;
	}
</style>
