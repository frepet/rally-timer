import { expect, it } from 'vitest';

import { formatMs, NO_VALUE } from '$lib/domain/common/duration';
import { t } from '$lib/stores/locale.svelte';

import { bestTotalGapText, gapText, timeAndLaps } from './gapText';

it('shows the time behind', () => {
	expect(gapText({ laps_down: 0, delta_ms: 1230 })).toBe('+0:01.23');
	expect(gapText({ laps_down: 0, delta_ms: 0 })).toBe('0');
	expect(gapText({ laps_down: null, delta_ms: null })).toBe('0');
});

it('shows laps down first', () => {
	expect(gapText({ laps_down: 1, delta_ms: 0 })).toBe(t.lapsDown(1));
	expect(gapText({ laps_down: 2, delta_ms: 1230 })).toBe(`${t.lapsDown(2)} +0:01.23`);
});

it('has no gap without a best total', () => {
	const standing = { best_total_ms: null, best_total_laps_down: null, best_total_delta_ms: null };
	expect(bestTotalGapText(standing)).toBe(NO_VALUE);
});

it('adds the lap count to a time when it is known', () => {
	expect(timeAndLaps(60_000, 3)).toBe(`${formatMs(60_000)} (3)`);
	expect(timeAndLaps(60_000, null)).toBe(formatMs(60_000));
	expect(timeAndLaps(null, 3)).toBe(NO_VALUE);
});
