import { describe, expect, it } from 'vitest';

import { resolveStageOutcome, type StageFinish } from './stageOutcome';

const finish = (timestamp: number, over: Partial<StageFinish> = {}): StageFinish => ({
	timestamp,
	penalty_ms: 0,
	dnf: false,
	synthetic: false,
	...over
});

describe('resolveStageOutcome', () => {
	it('returns elapsed ms between start and finish', () => {
		expect(resolveStageOutcome([1000], [finish(5000)])).toEqual({
			elapsed_ms: 4000,
			dnf: false,
			synthetic: false,
			start_ms: 1000,
			finish: finish(5000)
		});
	});

	it('uses the earliest valid finish when finishes are unsorted', () => {
		expect(resolveStageOutcome([1000], [finish(5000), finish(3000)])?.elapsed_ms).toBe(2000);
	});

	it('prefers a real finish that arrived late to the placeholder', () => {
		const outcome = resolveStageOutcome([1000], [finish(4000, { dnf: true }), finish(6000)]);
		expect(outcome).toMatchObject({ elapsed_ms: 5000, dnf: false });
	});

	it('measures from the latest start and ignores finishes before it', () => {
		expect(resolveStageOutcome([1000, 4000], [finish(3000), finish(9000)])?.elapsed_ms).toBe(5000);
	});

	it('returns null without a start or without a valid finish', () => {
		expect(resolveStageOutcome([], [finish(5000)])).toBeNull();
		expect(resolveStageOutcome([1000], [])).toBeNull();
		expect(resolveStageOutcome([6000], [finish(5000)])).toBeNull();
	});

	it('adds the penalty of the earliest finish, also when the car is read again before it is over', () => {
		const penalised = finish(3000, { penalty_ms: 10_000 });
		const outcome = resolveStageOutcome([1000], [finish(5000), penalised]);
		expect(outcome).toMatchObject({ elapsed_ms: 12_000, finish: penalised });
	});

	it('ignores a finish before the restart even if its penalty reaches past it', () => {
		expect(resolveStageOutcome([0, 30_000], [finish(20_000, { penalty_ms: 15_000 })])).toBeNull();
	});

	it('is a DNF only when no real finish is valid', () => {
		const placeholder = finish(9000, { dnf: true });
		expect(resolveStageOutcome([1000], [placeholder])?.dnf).toBe(true);
		expect(resolveStageOutcome([1000], [placeholder, finish(9500)])?.dnf).toBe(false);
	});

	it('is synthetic only when the winning finish is', () => {
		const estimated = finish(5000, { synthetic: true });
		expect(resolveStageOutcome([1000], [estimated])?.synthetic).toBe(true);
		expect(resolveStageOutcome([1000], [estimated, finish(4000)])?.synthetic).toBe(false);
	});
});
