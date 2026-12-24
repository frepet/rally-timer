import { expect, it } from 'vitest';

import { BASE_RATING } from '$lib/domain/ratings/elo';

import { applyRallyRatings } from './displayRatings';
import { buildRallyRows } from './rallyRows';
import { buildSubmittedStages } from './submittedStages';

const result = (driver: string, stage_name: string, elapsed_ms: number) => ({
	driver_uuid: driver,
	driver_name: driver,
	class_name: 'A',
	stage_name,
	stage_order: 0,
	elapsed_ms,
	dnf: false
});

it('adds the rating change of every stage and of the whole rally', () => {
	const stages = buildSubmittedStages([
		result('fast', 'SS1', 10_000),
		result('slow', 'SS1', 15_000),
		result('fast', 'SS2', 10_000)
	]);
	const { rows, stages: rated } = applyRallyRatings(
		{ rows: buildRallyRows(stages), stages },
		new Map([['slow', 1600]])
	);
	const fast = rows.find((row) => row.driver_uuid === 'fast')!;
	const slow = rows.find((row) => row.driver_uuid === 'slow')!;
	expect(fast.rating).toBe(BASE_RATING + fast.rating_delta!);
	expect(slow.rating).toBe(1600 + slow.rating_delta!);
	expect(fast.rating_delta).toBeGreaterThan(0);
	expect(rated[0].rows[0].rating_delta).toBe(fast.rating_delta);
	// A stage with a single driver says nothing about anyone's speed.
	expect(rated[1].rows[0].rating_delta).toBeUndefined();
});
