import { expect, it } from 'vitest';

import { rankStageRows } from './stageRows';

const result = (driver_name: string, stage_ms: number) => ({
	driver_uuid: driver_name,
	driver_name,
	class_name: 'A',
	stage_ms,
	penalty_ms: 0,
	dnf: false,
	synthetic: false
});

it('puts the fastest first, with gaps to the leader and to the driver before', () => {
	const rows = rankStageRows([result('slow', 90), result('fast', 60), result('middle', 70)]);
	expect(rows.map((row) => [row.driver_name, row.position, row.delta_p1, row.delta_prev])).toEqual([
		['fast', 1, 0, null],
		['middle', 2, 10, 10],
		['slow', 3, 30, 20]
	]);
});
