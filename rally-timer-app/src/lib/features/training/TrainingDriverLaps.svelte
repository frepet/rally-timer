<script lang="ts">
	import ClassChip from '$lib/components/ClassChip.svelte';
	import type { TrainingDriverResult } from '$lib/domain/training/training';
	import { t } from '$lib/stores/locale.svelte';

	import BestLap from './BestLap.svelte';
	import TrainingLapList from './TrainingLapList.svelte';

	/** Every lap of one driver. */
	let {
		driver,
		ondeletelap
	}: { driver: TrainingDriverResult; ondeletelap?: (gateEventId: number) => void } = $props();
</script>

<div class="min-w-0 rounded-lg ring-1 ring-surface-200 dark:ring-white/8">
	<div
		class="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 border-b border-surface-100 px-3 py-2 dark:border-white/8"
	>
		<div class="flex min-w-0 items-center gap-2">
			<h3 class="truncate font-semibold">{driver.driver_name}</h3>
			<ClassChip name={driver.class_name} />
		</div>
		<p class="stat">
			{driver.lap_count} · <span class="stat-label">{t.trainingBestLap}</span>
			<BestLap {driver} />
		</p>
	</div>
	<TrainingLapList laps={driver.laps} bestLapMs={driver.best_lap_ms} ondelete={ondeletelap} />
</div>
