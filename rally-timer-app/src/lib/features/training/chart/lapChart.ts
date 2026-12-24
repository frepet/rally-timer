// Browser-only: ECharts needs the DOM, and is loaded when the first chart is shown.

import type { ECharts, EChartsCoreOption } from 'echarts/core';

import type { ChartRange } from '$lib/domain/training/chartRange';

import { CHART_HEIGHT } from './layout';

export type LapChart = {
	/** Draws the chart. It stays zoomed in only if `keepZoom` is set. */
	update: (option: EChartsCoreOption, keepZoom: boolean) => void;
	resetZoom: () => void;
	dispose: () => void;
};

async function loadECharts(): Promise<typeof import('echarts/core')> {
	const [core, charts, components, renderers] = await Promise.all([
		import('echarts/core'),
		import('echarts/charts'),
		import('echarts/components'),
		import('echarts/renderers')
	]);
	core.use([
		charts.LineChart,
		charts.ScatterChart,
		components.GridComponent,
		components.TooltipComponent,
		components.DataZoomComponent,
		components.ToolboxComponent,
		renderers.CanvasRenderer
	]);
	return core;
}

function readView(chart: ECharts): ChartRange | null {
	const { dataZoom } = chart.getOption() as {
		dataZoom?: { startValue?: number; endValue?: number }[];
	};
	const { startValue, endValue } = dataZoom?.[0] ?? {};
	return startValue === undefined || endValue === undefined
		? null
		: { min: startValue, max: endValue };
}

/** Creates an empty chart in `host`. `onview` gets the shown time range when it is zoomed. */
export async function createLapChart(
	host: HTMLElement,
	onview: (view: ChartRange | null) => void
): Promise<LapChart> {
	const { init } = await loadECharts();
	const chart = init(host, undefined, { height: CHART_HEIGHT });
	const resetZoom = (): void => chart.dispatchAction({ type: 'dataZoom', start: 0, end: 100 });

	chart.on('datazoom', () => onview(readView(chart)));
	chart.getZr().on('dblclick', resetZoom);
	const resizes = new ResizeObserver(() => chart.resize());
	resizes.observe(host);

	return {
		update(option, keepZoom): void {
			// Series that are no longer in the option must go, which a plain merge does not do.
			chart.setOption(option, { replaceMerge: ['series'] });
			// Plain drag selects a time window instead of requiring the toolbox button first.
			chart.dispatchAction({
				type: 'takeGlobalCursor',
				key: 'dataZoomSelect',
				dataZoomSelectActive: true
			});
			if (!keepZoom) resetZoom();
		},
		resetZoom,
		dispose(): void {
			resizes.disconnect();
			chart.dispose();
		}
	};
}
