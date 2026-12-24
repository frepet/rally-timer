import { expect, it } from 'vitest';

import { formatMs } from '$lib/domain/common/duration';

import { paceLine, tooltipHtml } from './lapChartOption';

it('breaks the pace line between segments', () => {
	const point = (timestamp: number) => ({ timestamp, pace_ms: 10, sample_count: 1 });
	expect(paceLine([[point(100), point(200)], [point(900)]])).toEqual([
		[100, 10],
		[200, 10],
		[899, null],
		[900, 10]
	]);
	expect(paceLine([])).toEqual([]);
});

it('escapes the driver name in the tooltip', () => {
	const html = tooltipHtml({ seriesName: '<b>Eve</b>', seriesType: 'scatter', value: [0, 61_000] });
	expect(html).not.toContain('<');
	expect(html).toContain(formatMs(61_000));
});

it('has no tooltip outside the points', () => {
	expect(tooltipHtml({})).toBe('');
});
