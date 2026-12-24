<script lang="ts">
	import ClassChip from '$lib/components/ClassChip.svelte';
	import PositionBadge from '$lib/components/PositionBadge.svelte';
	import Stat from '$lib/components/Stat.svelte';
	import { formatMs } from '$lib/domain/common/duration';
	import type { DisplayStageRow } from '$lib/domain/rally/display';
	import RatingDelta from '$lib/features/ratings/RatingDelta.svelte';
	import { t } from '$lib/stores/locale.svelte';

	import DnfHint from './DnfHint.svelte';
	import PenaltyStat from './PenaltyStat.svelte';
	import TimeGaps from './TimeGaps.svelte';

	let { row }: { row: DisplayStageRow } = $props();
</script>

<div class="timing-row">
	<!-- One grid cell, although the hint has a tooltip beside its button. -->
	<div class="justify-self-center">
		{#if row.dnf}
			<DnfHint class="chip chip--danger">{t.dnf}</DnfHint>
		{:else}
			<PositionBadge position={row.position} />
		{/if}
	</div>
	<div class="min-w-0">
		<p class="truncate font-semibold text-surface-900 dark:text-white">{row.driver_name}</p>
		<div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
			<ClassChip name={row.class_name} />
			{#if row.synthetic}
				<span class="chip chip--warn" title={t.syntheticBadgeTitle}>{t.syntheticBadge}</span>
			{/if}
			<PenaltyStat ms={row.penalty_ms} />
			{#if row.rating_delta !== undefined}
				<Stat label={t.ratingDeltaLabel}><RatingDelta delta={row.rating_delta} /></Stat>
			{/if}
		</div>
	</div>
	<div class="flex flex-col items-end">
		{#if row.dnf}
			<DnfHint
				class="time text-xl text-surface-400 underline decoration-dotted decoration-1 underline-offset-4 sm:text-2xl dark:text-surface-500"
			>
				{formatMs(row.stage_ms)}
			</DnfHint>
		{:else}
			<span class="time text-xl text-surface-900 sm:text-2xl dark:text-white">
				{formatMs(row.stage_ms)}
			</span>
			{#if row.position !== 1}<TimeGaps {...row} />{/if}
		{/if}
	</div>
</div>
