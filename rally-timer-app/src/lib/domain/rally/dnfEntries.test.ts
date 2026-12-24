import { expect, it } from 'vitest';

import { listDnfs } from './dnfEntries';
import type { LiveFinishEvent } from './liveStages';

const drivers = [
	{ id: 1, name: 'Alice', rfid_tag: 'A' },
	{ id: 2, name: 'Bo', rfid_tag: 'B' }
];
const stages = [{ id: 7, name: 'SS1' }];
const start_events = [1, 2].map((driver_id) => ({ stage_id: 7, driver_id, ts: 1000 }));

type Finish = Omit<LiveFinishEvent, 'penalty_ms' | 'synthetic'>;
const finish = (event: Finish): LiveFinishEvent => ({ ...event, penalty_ms: 0, synthetic: false });

it('lists the DNFs that decide a result, not those a late finish has replaced', () => {
	const finish_events = [
		finish({ stage_id: 7, tag: 'A', ts: 90_000, dnf: true }),
		finish({ stage_id: 7, tag: 'B', ts: 90_000, dnf: true }),
		finish({ stage_id: 7, tag: 'B', ts: 95_000, dnf: false }),
		finish({ stage_id: 7, tag: 'unknown', ts: 90_000, dnf: true }),
		finish({ stage_id: 9, tag: 'A', ts: 90_000, dnf: true })
	];
	expect(listDnfs({ drivers, stages, start_events, finish_events })).toEqual([
		{ driver_name: 'Alice', driver_tag: 'A', stage_id: 7, stage_name: 'SS1' }
	]);
});
