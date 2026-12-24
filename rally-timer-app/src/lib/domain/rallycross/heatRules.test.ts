import { expect, it } from 'vitest';

import {
	heatCloseByHandError,
	heatCloseError,
	heatCreateError,
	heatStartError,
	rallycrossGateChangeError
} from './heatRules';

const pending = { started_at: null, closed_at: null };
const running = { started_at: 1, closed_at: null };
const closed = { started_at: 1, closed_at: 2 };
const closedByHand = { started_at: null, closed_at: 2 };

it('allows one running heat at a time', () => {
	expect(heatCreateError(false)).toBeNull();
	expect(heatCreateError(true)).toMatch(/active heat/);
	expect(heatStartError(pending, 'gate', true)).toMatch(/active heat/);
});

it('starts a heat once, and only with a gate', () => {
	expect(heatStartError(pending, 'gate', false)).toBeNull();
	expect(heatStartError(pending, null, false)).toMatch(/gate/);
	expect(heatStartError(running, 'gate', true)).toMatch(/already started/);
	expect(heatStartError(closed, 'gate', false)).toMatch(/already closed/);
	expect(heatStartError(closedByHand, 'gate', false)).toMatch(/already closed/);
});

it('closes only a running heat', () => {
	expect(heatCloseError(running)).toBeNull();
	expect(heatCloseError(pending)).toMatch(/not started/);
	expect(heatCloseError(closed)).toMatch(/already closed/);
});

it('takes a finishing order only for a heat that was not started', () => {
	expect(heatCloseByHandError(pending)).toBeNull();
	expect(heatCloseByHandError(running)).toMatch(/by hand/);
	expect(heatCloseByHandError(closedByHand)).toMatch(/already closed/);
});

it('keeps the gate while a heat is running', () => {
	expect(rallycrossGateChangeError(false)).toBeNull();
	expect(rallycrossGateChangeError(true)).toMatch(/gates/);
});
