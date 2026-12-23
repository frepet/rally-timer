<script lang="ts">
	import { TrashBinOutline } from 'flowbite-svelte-icons';

	import RssiReading from '$lib/components/RssiReading.svelte';
	import { formatMs } from '$lib/domain/common/duration';
	import type { TrainingLap } from '$lib/domain/training/training';
	import { t } from '$lib/stores/locale.svelte';
	import { edgeFade } from '$lib/ui/edgeFade';

	let {
		laps,
		bestLapMs,
		ondelete
	}: {
		laps: TrainingLap[];
		bestLapMs: number | null;
		/** Without it laps can't be deleted. */
		ondelete?: (gateEventId: number) => void;
	} = $props();

	let list = $state<HTMLUListElement>();
	let lapsShown = 0;

	// Starts at the latest lap, and follows along when there is a new one.
	$effect(() => {
		if (laps.length > lapsShown)
			list?.scrollTo({ top: list.scrollHeight, behavior: lapsShown === 0 ? 'auto' : 'smooth' });
		lapsShown = laps.length;
	});
</script>

<ul
	bind:this={list}
	use:edgeFade={'y'}
	class="max-h-50 divide-y divide-surface-100 overflow-y-auto [--fade:1.5rem] dark:divide-white/5"
>
	{#each laps as lap, i (lap.gate_event_id)}
		{@const isBest = lap.lap_ms === bestLapMs}
		<li
			class="flex min-h-10 items-center justify-between gap-2 px-3 py-1.5 text-sm {isBest
				? 'bg-green-50 dark:bg-green-500/8'
				: ''}"
		>
			<div class="flex items-center gap-3">
				<span class="stat-label w-12">{t.trainingLapNumber(i + 1)}</span>
				<span class="time text-base {isBest ? 'text-green-700 dark:text-green-400' : ''}"
					>{formatMs(lap.lap_ms)}</span
				>
				{#if isBest}<span class="chip chip--ok">{t.trainingBestLap}</span>{/if}
			</div>
			<div class="flex items-center gap-3">
				{#if lap.rssi !== null}
					<span class="stat text-surface-400">
						{t.trainingRssi}
						<RssiReading rssi={lap.rssi} delta={lap.rssi_delta ?? null} />
					</span>
				{/if}
				{#if ondelete}
					<button
						type="button"
						class="rounded p-1 text-surface-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10 dark:hover:text-red-400"
						onclick={() => ondelete(lap.gate_event_id)}
						aria-label={t.delete}
					>
						<TrashBinOutline size="xs" />
					</button>
				{/if}
			</div>
		</li>
	{/each}
</ul>
