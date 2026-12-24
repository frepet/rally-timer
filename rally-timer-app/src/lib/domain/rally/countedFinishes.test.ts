import { describe, expect, it } from 'vitest';

import { drivingTimes, fixableDnf, stageFinishers, type RecordedFinish } from './countedFinishes';
import type { StartRow } from './stageTimes';

const start = (driver_id: number, ts_ms: number, stage_id = 1): StartRow => ({
	driver_id,
	stage_id,
	ts_ms,
	driver_uuid: `uuid-${driver_id}`,
	driver_name: `Driver ${driver_id}`,
	driver_tag: `T${driver_id}`,
	class_id: 1,
	class_name: 'A',
	stage_name: `SS${stage_id}`
});

const finish = (
	id: number,
	driver_id: number,
	timestamp: number,
	over: Partial<RecordedFinish> = {}
): RecordedFinish => ({
	id,
	stage_id: 1,
	tag: `T${driver_id}`,
	timestamp,
	penalty_ms: 0,
	dnf: false,
	synthetic: false,
	...over
});

// Driver 1 finished, was sent back to the start and finished again.
const restarted = {
	starts: [start(1, 1000), start(1, 50_000)],
	finishes: [finish(10, 1, 21_000), finish(11, 1, 80_000, { penalty_ms: 5000 })]
};

describe('stageFinishers', () => {
	it('gives the finish after the restart, which is the one that counts', () => {
		expect(stageFinishers(1, restarted.starts, restarted.finishes)).toEqual([
			{
				finish_event_id: 11,
				timestamp: 80_000,
				penalty_ms: 5000,
				driver_id: 1,
				driver_name: 'Driver 1'
			}
		]);
	});

	it('leaves out drivers without a real finish and other stages', () => {
		const starts = [start(2, 0), start(1, 0), start(3, 0), start(4, 0, 2)];
		const finishes = [
			finish(1, 1, 100),
			finish(2, 2, 200),
			finish(3, 3, 300, { dnf: true }),
			finish(4, 4, 400, { stage_id: 2 })
		];
		expect(stageFinishers(1, starts, finishes).map((f) => f.finish_event_id)).toEqual([1, 2]);
	});
});

describe('drivingTimes', () => {
	it('has one time per driver and stage, from the restart and without penalties', () => {
		expect(drivingTimes(restarted.starts, restarted.finishes)).toEqual([
			{ driver_tag: 'T1', stage_id: 1, elapsed_ms: 30_000 }
		]);
	});
});

describe('fixableDnf', () => {
	// Driver 1 needs half of driver 2's time on SS2, and has a DNF on SS1.
	const starts = [start(1, 0), start(2, 0), start(1, 0, 2), start(2, 0, 2)];
	const placeholder = finish(1, 1, 90_000, { dnf: true });
	const others = [
		finish(2, 2, 60_000),
		finish(3, 1, 20_000, { stage_id: 2 }),
		finish(4, 2, 40_000, { stage_id: 2 })
	];

	it('gives the placeholder with the time the driver would likely have set', () => {
		expect(fixableDnf('T1', 1, starts, [placeholder, ...others])).toEqual({
			finish_event_id: 1,
			start_ms: 0,
			estimated_ms: 30_000
		});
	});

	it('refuses when a real finish was uploaded late', () => {
		const late = finish(5, 1, 95_000);
		expect(fixableDnf('T1', 1, starts, [placeholder, late, ...others])).toBeNull();
	});

	it('has no estimate without other results', () => {
		expect(fixableDnf('T1', 1, starts, [placeholder])?.estimated_ms).toBeNull();
	});
});
