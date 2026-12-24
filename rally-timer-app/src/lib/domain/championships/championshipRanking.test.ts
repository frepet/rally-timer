import { describe, expect, it } from 'vitest';

import { type ChampionshipResultRow, rankChampionshipResults } from './championshipRanking';

describe('rankChampionshipResults', () => {
	const rx = (
		driver_name: string,
		heat_position: number,
		elapsed_ms: number | null,
		class_id = 1,
		dnf = false
	): ChampionshipResultRow => ({
		rally_id: 'rx1',
		rally_name: 'Måndagsrace',
		event_type: 'rallycross',
		stage_name: 'Rallycross heat 1',
		driver_uuid: `uuid-${driver_name}`,
		driver_name,
		class_id,
		class_name: `C${class_id}`,
		elapsed_ms,
		best_lap_ms: null,
		dnf,
		heat_position,
		lap_times_ms: null
	});
	const positions = (rows: ChampionshipResultRow[]): Record<string, number> =>
		Object.fromEntries(rankChampionshipResults(rows).map((r) => [r.driver_name, r.position]));

	it('ranks a rallycross event by heat placing, not by time (lapped finishers)', () => {
		// 30/11-26: Johan finished 2nd one lap down, so his time is longer than those behind him.
		expect(
			positions([
				rx('Fredrik', 1, 486883),
				rx('Johan', 2, 500389),
				rx('Tomas', 3, 488409),
				rx('Kent', 4, 490021),
				rx('Richard', 5, 489275),
				rx('Kevin', 6, 501395)
			])
		).toEqual({ Fredrik: 1, Johan: 2, Tomas: 3, Kent: 4, Richard: 5, Kevin: 6 });
	});

	it('keeps heat order among DNFs and ranks each class separately', () => {
		expect(
			positions([
				rx('Johan', 1, 625602),
				rx('Celica', 2, 628284, 2),
				rx('William', 3, 646557),
				rx('Wetterflod', 4, null, 1, true),
				rx('Peter', 5, null, 1, true),
				rx('Fredrik', 6, null, 1, true)
			])
		).toEqual({ Johan: 1, William: 2, Wetterflod: 3, Peter: 4, Fredrik: 5, Celica: 1 });
	});

	it('separates drivers on equal points by laps before time, as the event page does', () => {
		const lap = 17_000;
		const second = { stage_name: 'Rallycross heat 2' };
		expect(
			positions([
				{ ...rx('Cy', 1, 5 * lap), lap_times_ms: Array(5).fill(lap) },
				{ ...rx('Bo', 2, 4 * lap), lap_times_ms: Array(4).fill(lap) },
				{ ...rx('Di', 1, 5 * lap + 1), ...second, lap_times_ms: Array(5).fill(lap) },
				{ ...rx('Anna', 2, 5 * lap + 2), ...second, lap_times_ms: Array(5).fill(lap) }
			])
		).toEqual({ Cy: 1, Di: 2, Anna: 3, Bo: 4 });
	});

	describe('for rally events', () => {
		const time = (
			driver_name: string,
			elapsed_ms: number,
			over: Partial<ChampionshipResultRow> = {}
		): ChampionshipResultRow => ({
			...rx(driver_name, 0, elapsed_ms),
			rally_id: 'r1',
			event_type: 'rally',
			stage_name: 'SS1',
			heat_position: null,
			...over
		});

		it('has no positions without results', () => {
			expect(rankChampionshipResults([])).toEqual([]);
		});

		it('ranks by finished stages, then total time, then name', () => {
			const second = { stage_name: 'SS2' };
			const rows = [
				time('One stage', 10),
				time('Slow', 100),
				time('Slow', 200, second),
				time('Bo', 100),
				time('Bo', 100, second),
				time('Al', 150),
				time('Al', 50, second)
			];
			expect(positions(rows)).toEqual({ Al: 1, Bo: 2, Slow: 3, 'One stage': 4 });
		});

		it('ranks a DNF by time like the others: its penalty time is the punishment', () => {
			expect(positions([time('Bo', 440), time('Di', 400, { dnf: true })])).toEqual({
				Di: 1,
				Bo: 2
			});
		});

		it('starts over for every event and class', () => {
			const rows = [
				time('Al', 100),
				time('Bo', 200),
				time('Cy', 300, { class_id: 2 }),
				time('Di', 400, { rally_id: 'r2' })
			];
			expect(positions(rows)).toEqual({ Al: 1, Bo: 2, Cy: 1, Di: 1 });
		});
	});
});
