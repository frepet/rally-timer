import { expect, it } from 'vitest';

import type { ChampionshipResultRow } from './championshipRanking';
import { buildChampionshipStandings } from './championshipStandings';

function row(driver: string, elapsed_ms: number, dnf = false): ChampionshipResultRow {
	return {
		rally_id: 'r1',
		rally_name: 'Norway',
		event_type: 'rally',
		stage_name: 'SS1',
		driver_uuid: driver,
		driver_name: driver,
		class_id: 1,
		class_name: 'A',
		elapsed_ms,
		best_lap_ms: null,
		dnf,
		heat_position: null,
		lap_times_ms: null
	};
}

it('awards points by position and hides the total of a DNF', () => {
	const standings = buildChampionshipStandings([row('Bob', 9000, true), row('Alice', 5000)]);
	expect(standings.map((s) => [s.driver_name, s.rally_points[0].position])).toEqual([
		['Alice', 1],
		['Bob', 2]
	]);
	expect(standings.map((s) => s.rally_points[0].total_ms)).toEqual([5000, null]);
	expect(standings[0].total_points).toBeGreaterThan(standings[1].total_points);
});
