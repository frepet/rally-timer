import { expect, it } from 'vitest';

import { listDnfs } from './dnfEntries';

it('lists DNFs of known drivers with names', () => {
	const dnfs = listDnfs({
		drivers: [{ name: 'Alice', rfid_tag: 'A' }],
		stages: [{ id: 1, name: 'SS1' }],
		finish_events: [
			{ stage_id: 1, tag: 'A', dnf: true },
			{ stage_id: 1, tag: 'A', dnf: false },
			{ stage_id: 1, tag: 'unknown', dnf: true },
			{ stage_id: 9, tag: 'A', dnf: true }
		]
	});
	expect(dnfs).toEqual([{ driver_name: 'Alice', driver_tag: 'A', stage_id: 1, stage_name: 'SS1' }]);
});
