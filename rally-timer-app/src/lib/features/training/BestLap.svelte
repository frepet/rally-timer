<script lang="ts">
	import { formatMs } from '$lib/domain/common/duration';
	import { bestLapNumber, type TrainingDriverResult } from '$lib/domain/training/training';

	/** A driver's best lap time, with the lap's number. */
	let { driver }: { driver: TrainingDriverResult } = $props();
	const lapNumber = $derived(bestLapNumber(driver.laps, driver.best_lap_ms));
</script>

<span class="time">{formatMs(driver.best_lap_ms)}</span>
{#if lapNumber !== null}<span class="stat text-surface-400">({lapNumber})</span>{/if}
