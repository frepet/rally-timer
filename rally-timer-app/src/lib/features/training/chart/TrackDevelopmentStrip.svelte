<script lang="ts">
	import { formatMs } from '$lib/domain/common/duration';
	import type { ChartRange } from '$lib/domain/training/chartRange';
	import type { TrackDevelopmentInterval } from '$lib/domain/training/trackDevelopment';
	import { localClock } from '$lib/ui/localDate';

	import { CHART_MARGIN } from './layout';

	/** How fast one driver or the whole track was over time, as a strip from green to red. */
	let {
		name,
		description,
		intervals,
		range
	}: {
		name: string;
		description: string;
		intervals: TrackDevelopmentInterval[];
		range: ChartRange;
	} = $props();

	const percentOfRange = (ms: number): number => (ms / (range.max - range.min)) * 100;

	/** From green (hue 120) for the fastest interval to red (hue 0) for the slowest. */
	function heatColor(intensity: number | null): string {
		if (intensity === null) return 'var(--color-surface-200)';
		return `hsl(${120 * (1 - intensity)} 72% 42%)`;
	}
</script>

<div
	class="grid items-center"
	style:grid-template-columns="{CHART_MARGIN.left}px minmax(0, 1fr) {CHART_MARGIN.right}px"
>
	<span
		class="truncate pr-2 text-right text-xs text-surface-600 dark:text-surface-300"
		title={name}
	>
		{name}
	</span>
	<div
		class="relative h-3 overflow-hidden rounded-full"
		role="img"
		aria-label="{name}: {description}"
	>
		{#each intervals as { start_timestamp: start, end_timestamp: end, ...interval } (start)}
			<span
				class="absolute inset-y-0"
				style:left="{percentOfRange(start - range.min)}%"
				style:width="{percentOfRange(end - start)}%"
				style:background-color={heatColor(interval.intensity)}
				title="{localClock(start)}–{localClock(end)} · {formatMs(interval.average_lap_ms)}"
			></span>
		{/each}
	</div>
</div>
