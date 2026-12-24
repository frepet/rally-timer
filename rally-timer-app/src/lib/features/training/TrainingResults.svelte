<script lang="ts">
	import type { TrainingDriverResult } from '$lib/domain/training/training';
	import { t } from '$lib/stores/locale.svelte';

	import TrainingLapChart from './chart/TrainingLapChart.svelte';
	import TrainingDriverLaps from './TrainingDriverLaps.svelte';
	import TrainingLeaderboard from './TrainingLeaderboard.svelte';

	/** Everything a training shows: leaderboard, lap chart and the laps of each driver. */
	let {
		drivers,
		ondeletelap
	}: {
		drivers: TrainingDriverResult[];
		/** Without it laps can't be deleted. */
		ondeletelap?: (gateEventId: number) => void;
	} = $props();
</script>

{#if drivers.length}
	<TrainingLeaderboard {drivers} />
	<TrainingLapChart {drivers} />
	<div class="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
		{#each drivers as driver (driver.driver_id)}
			{#if driver.laps.length}<TrainingDriverLaps {driver} {ondeletelap} />{/if}
		{/each}
	</div>
{:else}
	<p class="empty">{t.trainingNoLapsYet}</p>
{/if}
