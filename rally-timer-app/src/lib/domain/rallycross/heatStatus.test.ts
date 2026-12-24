import { expect, it } from 'vitest';

import { heatStatus } from './heatStatus';

it('tells how far a heat has come', () => {
	expect(heatStatus({ started_at: null, closed_at: null })).toBe('pending');
	expect(heatStatus({ started_at: 1, closed_at: null })).toBe('running');
	expect(heatStatus({ started_at: 1, closed_at: 2 })).toBe('closed');
	expect(heatStatus({ started_at: null, closed_at: 2 })).toBe('closed');
});
