<script lang="ts">
	import { untrack } from 'svelte';
	import { Button } from 'flowbite-svelte';

	import { chartBounds, type ChartRange, isZoomedIn } from '$lib/domain/training/chartRange';
	import { type DriverSelection, isShown } from '$lib/domain/training/driverSelection';
	import { buildTrackDevelopment } from '$lib/domain/training/trackDevelopment';
	import type { TrainingChartSeries } from '$lib/domain/training/trainingChart';
	import { t } from '$lib/stores/locale.svelte';
	import { toCanvasColor } from '$lib/ui/canvasColor';
	import { isDarkMode } from '$lib/ui/darkMode.svelte';

	import { createLapChart, type LapChart } from './lapChart';
	import { type LapChartColors, lapChartOption } from './lapChartOption';
	import { CHART_HEIGHT } from './layout';
	import { seriesColorVariable } from './seriesColor';
	import TrackDevelopment from './TrackDevelopment.svelte';

	/** The zoomable chart itself, with the track development for the same time range below. */
	let { series, selection }: { series: TrainingChartSeries[]; selection: DriverSelection } =
		$props();

	let host = $state<HTMLDivElement>();
	let chart = $state.raw<LapChart | null>(null);
	/** What the user has zoomed to; null before the first drawing. */
	let view = $state.raw<ChartRange | null>(null);

	const shownSeries = $derived(series.filter((driver) => isShown(selection, driver.driver_id)));
	const trackDevelopment = $derived(
		buildTrackDevelopment(series.flatMap((driver) => driver.all_points))
	);
	const bounds = $derived(
		chartBounds(
			shownSeries.flatMap((driver) => driver.points),
			trackDevelopment
		)
	);
	const zoomedIn = $derived(view !== null && bounds !== null && isZoomedIn(view, bounds.time));

	function themeColor(element: HTMLElement, variable: string): string {
		return toCanvasColor(getComputedStyle(element).getPropertyValue(variable));
	}

	function chartColors(element: HTMLElement, dark: boolean): LapChartColors {
		return {
			text: themeColor(element, dark ? '--color-surface-400' : '--color-surface-600'),
			grid: themeColor(element, dark ? '--color-surface-750' : '--color-surface-200'),
			frame: themeColor(element, dark ? '--color-surface-600' : '--color-surface-300'),
			sliderFill: dark ? 'rgba(148, 163, 184, 0.25)' : 'rgba(100, 116, 139, 0.2)',
			pointBorder: dark ? themeColor(element, '--color-surface-850') : '#ffffff'
		};
	}

	$effect(() => {
		if (!host) return;
		let unmounted = false;
		let created: LapChart | null = null;
		createLapChart(host, (range) => (view = range)).then((lapChart) => {
			if (unmounted) return lapChart.dispose();
			chart = created = lapChart;
		});
		return () => {
			unmounted = true;
			created?.dispose();
		};
	});

	$effect(() => {
		if (!chart || !host || !bounds) return;
		const element = host;
		const colors = chartColors(element, isDarkMode());
		// A driver keeps their colour when others are hidden.
		const colored = series.flatMap((data, i) =>
			shownSeries.includes(data)
				? [{ data, color: themeColor(element, seriesColorVariable(i)) }]
				: []
		);
		// New laps extend the time range; follow it unless the user has zoomed in.
		chart.update(
			lapChartOption(colored, bounds, colors),
			untrack(() => zoomedIn)
		);
	});
</script>

<div class="hint flex min-h-8 items-center justify-between gap-3 text-xs">
	<p>{t.trainingChartZoomHint}</p>
	{#if zoomedIn}
		<Button size="xs" color="light" onclick={() => chart?.resetZoom()}>
			{t.trainingChartResetZoom}
		</Button>
	{/if}
</div>
<div
	bind:this={host}
	class="w-full"
	style:height="{CHART_HEIGHT}px"
	role="img"
	aria-label={t.trainingChartAriaLabel}
></div>
{#if bounds}
	<TrackDevelopment {series} overall={trackDevelopment} range={view ?? bounds.time} />
{/if}
