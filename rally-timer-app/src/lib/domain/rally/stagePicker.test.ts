import { describe, expect, it } from 'vitest';

import { defaultStage, shownStage, stepStage } from './stagePicker';

const names = ['SS1', 'SS2', 'SS3'];

describe('stepStage', () => {
	it('moves to the neighbouring stage', () => {
		expect(stepStage(names, 'SS2', 1)).toBe('SS3');
		expect(stepStage(names, 'SS2', -1)).toBe('SS1');
	});
	it('stops at the ends instead of wrapping', () => {
		expect(stepStage(names, 'SS3', 1)).toBe('SS3');
		expect(stepStage(names, 'SS1', -1)).toBe('SS1');
	});
	it('falls back to the first stage when the active one is unknown', () => {
		expect(stepStage(names, null, 1)).toBe('SS1');
		expect(stepStage(names, 'gone', -1)).toBe('SS1');
	});
	it('returns null when there are no stages', () => {
		expect(stepStage([], 'SS1', 1)).toBeNull();
	});
});

describe('defaultStage', () => {
	const stages = (...statuses: ('live' | 'closed' | 'upcoming')[]) =>
		statuses.map((status, i) => ({ name: `SS${i + 1}`, status }));

	it('prefers the live stage', () => {
		expect(defaultStage(stages('closed', 'live', 'upcoming'))).toBe('SS2');
	});
	it('shows the latest closed stage between stages', () => {
		expect(defaultStage(stages('closed', 'closed', 'upcoming'))).toBe('SS2');
	});
	it('shows the first stage before the rally', () => {
		expect(defaultStage(stages('upcoming', 'upcoming'))).toBe('SS1');
		expect(defaultStage([])).toBeNull();
	});
});

describe('shownStage', () => {
	const stages = [
		{ name: 'SS1', status: 'closed' as const },
		{ name: 'SS2', status: 'live' as const }
	];

	it('stays when another stage goes live', () => {
		expect(shownStage(stages, 'SS1')).toBe('SS1');
	});
	it('starts over when there is none, or it was renamed or deleted', () => {
		expect(shownStage(stages, null)).toBe('SS2');
		expect(shownStage(stages, 'Gone')).toBe('SS2');
	});
});
