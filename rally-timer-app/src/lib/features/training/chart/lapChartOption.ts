import type { EChartsCoreOption } from 'echarts/core';

import { formatMs, SECOND_MS } from '$lib/domain/common/duration';
import type { ChartBounds } from '$lib/domain/training/chartRange';
import { RACE_PACE_WINDOW, type TrainingPacePoint } from '$lib/domain/training/racePace';
import type { TrainingChartSeries } from '$lib/domain/training/trainingChart';
import { t } from '$lib/stores/locale.svelte';
import { localClock } from '$lib/ui/localDate';

import { CHART_MARGIN } from './layout';

/** Concrete colours, as a canvas needs them. */
export type LapChartColors = {
	text: string;
	grid: string;
	frame: string;
	sliderFill: string;
	pointBorder: string;
};

export type ColoredSeries = { data: TrainingChartSeries; color: string };

function escapeHtml(text: string): string {
	return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

/** `[time, pace]` pairs, where a null pace breaks the line across a long pause. */
export function paceLine(segments: TrainingPacePoint[][]): [number, number | null][] {
	return segments.flatMap((segment, i) => {
		const points = segment.map((point): [number, number] => [point.timestamp, point.pace_ms]);
		return i === 0 ? points : [[segment[0].timestamp - 1, null], ...points];
	});
}

function paceSeries({ data, color }: ColoredSeries): object {
	return {
		id: `pace-${data.driver_id}`,
		name: data.driver_name,
		type: 'line',
		data: paceLine(data.pace_segments),
		connectNulls: false,
		// The symbols are invisible, but give the tooltip something to hit.
		symbol: 'circle',
		symbolSize: 10,
		itemStyle: { color, opacity: 0 },
		lineStyle: { color, width: 2, cap: 'round', join: 'round' },
		emphasis: { itemStyle: { opacity: 1 }, lineStyle: { width: 2 } },
		z: 2
	};
}

function lapSeries({ data, color }: ColoredSeries, borderColor: string): object {
	return {
		id: `lap-${data.driver_id}`,
		name: data.driver_name,
		type: 'scatter',
		data: data.points.map((point) => [point.timestamp, point.lap_ms]),
		symbolSize: 6,
		itemStyle: { color, borderColor, borderWidth: 1.5 },
		z: 3
	};
}

type TooltipParams = {
	seriesName?: string;
	seriesType?: string;
	value?: [number, number];
};

/** Returns HTML, so the driver's name is escaped. */
export function tooltipHtml({ seriesName = '', seriesType, value }: TooltipParams): string {
	if (!value) return '';
	const [timestamp, ms] = value;
	const label =
		seriesType === 'line'
			? `${t.trainingChartPace(RACE_PACE_WINDOW)}: ${formatMs(ms)}`
			: formatMs(ms);
	return `${escapeHtml(seriesName)} · ${label} · ${localClock(timestamp, { seconds: true })}`;
}

function zoomControls(colors: LapChartColors): object[] {
	const shared = { xAxisIndex: 0, filterMode: 'none' };
	return [
		{ ...shared, type: 'inside', zoomOnMouseWheel: 'ctrl', moveOnMouseMove: false },
		{
			...shared,
			type: 'slider',
			left: CHART_MARGIN.left,
			right: CHART_MARGIN.right,
			bottom: 8,
			height: 22,
			borderColor: colors.frame,
			backgroundColor: 'transparent',
			fillerColor: colors.sliderFill,
			dataBackground: {
				lineStyle: { color: colors.frame },
				areaStyle: { color: colors.grid }
			},
			selectedDataBackground: {
				lineStyle: { color: colors.text },
				areaStyle: { color: colors.frame }
			},
			handleStyle: { color: colors.text, borderColor: colors.frame },
			moveHandleStyle: { color: colors.frame },
			textStyle: { color: colors.text },
			showDetail: false
		}
	];
}

/** What the time and the lap axis have in common. */
function axis(
	name: string,
	nameGap: number,
	colors: LapChartColors,
	formatter: (value: number) => string
): object {
	return {
		name,
		nameGap,
		nameLocation: 'middle',
		nameTextStyle: { color: colors.text, fontWeight: 600, fontSize: 12 },
		axisLabel: { color: colors.text, formatter },
		axisLine: { show: false },
		axisTick: { show: false }
	};
}

/** Everything ECharts needs to draw the lap times and the race pace of some drivers. */
export function lapChartOption(
	series: ColoredSeries[],
	bounds: ChartBounds,
	colors: LapChartColors
): EChartsCoreOption {
	return {
		animation: false,
		grid: { ...CHART_MARGIN, show: true, borderColor: colors.frame },
		textStyle: { color: colors.text },
		tooltip: { trigger: 'item', confine: true, formatter: tooltipHtml },
		toolbox: {
			right: CHART_MARGIN.right,
			top: 0,
			itemSize: 14,
			iconStyle: { borderColor: colors.text },
			feature: {
				dataZoom: {
					yAxisIndex: 'none',
					title: { zoom: t.trainingChartZoomSelect, back: t.trainingChartZoomBack }
				}
			}
		},
		dataZoom: zoomControls(colors),
		xAxis: {
			type: 'time',
			...bounds.time,
			...axis(t.trainingChartTimeAxis, 30, colors, (ms) => localClock(ms)),
			splitLine: { show: true, lineStyle: { color: colors.grid, type: [2, 4] } }
		},
		yAxis: {
			type: 'value',
			...bounds.lap,
			splitNumber: 4,
			...axis(t.trainingChartLapAxis, 46, colors, (ms) => (ms / SECOND_MS).toFixed(1)),
			splitLine: { lineStyle: { color: colors.grid } }
		},
		series: [
			...series.map(paceSeries),
			...series.map((driver) => lapSeries(driver, colors.pointBorder))
		]
	};
}
