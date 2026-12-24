import { expect, it } from 'vitest';

import { HOUR_MS, MINUTE_MS, SECOND_MS } from '$lib/domain/common/duration';
import { t } from '$lib/stores/locale.svelte';

import { timeAgo } from './timeAgo';

it('uses the largest whole unit', () => {
	const now = 100 * HOUR_MS;
	const ago = (age: number): string => timeAgo(now - age, now);
	expect(ago(9 * SECOND_MS)).toBe(t.justNow);
	expect(ago(10 * SECOND_MS)).toBe(t.ago('10s'));
	expect(ago(MINUTE_MS)).toBe(t.ago('1m'));
	expect(ago(59.9 * MINUTE_MS)).toBe(t.ago('59m'));
	expect(ago(50 * HOUR_MS)).toBe(t.ago('50h'));
});
