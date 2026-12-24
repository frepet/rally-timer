import { describe, expect, it } from 'vitest';

import { computeStartOrder, nextClassBatch, type StartOrderDriver } from './startOrder';

const after = (finished_stages: number, total_ms: number) => ({ finished_stages, total_ms });

function driver(
	overrides: Partial<StartOrderDriver> & { id: number; name: string }
): StartOrderDriver {
	return {
		rfid_tag: `tag-${overrides.id}`,
		class_id: 1,
		class_name: 'A',
		class_start_priority: 0,
		progress: null,
		rating: 1500,
		...overrides
	};
}

describe('computeStartOrder', () => {
	it('returns empty array for no drivers', () => {
		expect(computeStartOrder([])).toEqual([]);
	});

	it('puts a driver who missed a stage behind those who drove them all, as in the results', () => {
		const result = computeStartOrder([
			driver({ id: 1, name: 'Missed one', progress: after(1, 60) }),
			driver({ id: 2, name: 'Drove all', progress: after(2, 125) })
		]);
		expect(result.map((d) => d.name)).toEqual(['Drove all', 'Missed one']);
	});

	it('strips internal sort fields from output', () => {
		const result = computeStartOrder([driver({ id: 1, name: 'Alice' })]);
		expect(result[0]).toEqual({
			id: 1,
			name: 'Alice',
			rfid_tag: 'tag-1',
			class_id: 1,
			class_name: 'A'
		});
	});

	it('orders classes by start_priority descending', () => {
		const result = computeStartOrder([
			driver({ id: 1, name: 'Bob', class_id: 2, class_name: 'B', class_start_priority: 1 }),
			driver({ id: 2, name: 'Alice', class_id: 1, class_name: 'A', class_start_priority: 5 })
		]);
		expect(result.map((d) => d.name)).toEqual(['Alice', 'Bob']);
	});

	it('breaks priority ties by class name ascending', () => {
		const result = computeStartOrder([
			driver({ id: 1, name: 'Bob', class_id: 2, class_name: 'B', class_start_priority: 0 }),
			driver({ id: 2, name: 'Alice', class_id: 1, class_name: 'A', class_start_priority: 0 })
		]);
		expect(result.map((d) => d.class_name)).toEqual(['A', 'B']);
	});

	it('keeps all drivers of one class together before the next class starts', () => {
		const result = computeStartOrder([
			driver({ id: 1, name: 'Alice', class_id: 1, class_name: 'A', class_start_priority: 5 }),
			driver({ id: 2, name: 'Bob', class_id: 2, class_name: 'B', class_start_priority: 1 }),
			driver({ id: 3, name: 'Carol', class_id: 1, class_name: 'A', class_start_priority: 5 }),
			driver({ id: 4, name: 'Dan', class_id: 2, class_name: 'B', class_start_priority: 1 })
		]);
		expect(result.map((d) => d.class_name)).toEqual(['A', 'A', 'B', 'B']);
	});

	it('within a class, ranked drivers go first, unranked follow by rating', () => {
		const result = computeStartOrder([
			driver({ id: 1, name: 'Charlie', progress: after(1, 210000), rating: 1400 }),
			driver({ id: 2, name: 'Bob', progress: null, rating: 1500 }),
			driver({ id: 3, name: 'Alice', progress: null, rating: 1600 })
		]);
		expect(result.map((d) => d.name)).toEqual(['Charlie', 'Alice', 'Bob']);
	});

	it('orders unranked drivers by rating descending, not alphabetically', () => {
		const result = computeStartOrder([
			driver({ id: 1, name: 'Alice', rating: 1450 }),
			driver({ id: 2, name: 'Bob', rating: 1700 }),
			driver({ id: 3, name: 'Carol', rating: 1550 })
		]);
		expect(result.map((d) => d.name)).toEqual(['Bob', 'Carol', 'Alice']);
	});

	it('breaks equal rating ties by name ascending', () => {
		const result = computeStartOrder([
			driver({ id: 1, name: 'Bob', rating: 1500 }),
			driver({ id: 2, name: 'Alice', rating: 1500 })
		]);
		expect(result.map((d) => d.name)).toEqual(['Alice', 'Bob']);
	});

	it('ignores rating once drivers have a cumulative time', () => {
		const result = computeStartOrder([
			driver({ id: 1, name: 'Alice', progress: after(1, 250000), rating: 1800 }),
			driver({ id: 2, name: 'Bob', progress: after(1, 210000), rating: 1200 })
		]);
		expect(result.map((d) => d.name)).toEqual(['Bob', 'Alice']);
	});

	it('within a class, ranked drivers lead fastest first (leader first)', () => {
		const result = computeStartOrder([
			driver({ id: 1, name: 'Alice', progress: after(1, 210000) }),
			driver({ id: 2, name: 'Bob', progress: after(1, 250000) }),
			driver({ id: 3, name: 'Carol', progress: after(1, 230000) })
		]);
		expect(result.map((d) => d.name)).toEqual(['Alice', 'Carol', 'Bob']);
	});

	it('breaks equal total_ms ties by name ascending', () => {
		const result = computeStartOrder([
			driver({ id: 1, name: 'Bob', progress: after(1, 210000) }),
			driver({ id: 2, name: 'Alice', progress: after(1, 210000) })
		]);
		expect(result.map((d) => d.name)).toEqual(['Alice', 'Bob']);
	});

	it('Norway rally — Group A (priority 5) starts before Group N (priority 1); within each, fastest first then unranked', () => {
		const drivers: StartOrderDriver[] = [
			driver({
				id: 1,
				name: 'Alice',
				class_id: 1,
				class_name: 'A',
				class_start_priority: 5,
				progress: after(1, 440000)
			}),
			driver({
				id: 2,
				name: 'Diana',
				class_id: 1,
				class_name: 'A',
				class_start_priority: 5,
				progress: after(1, 423000)
			}),
			driver({
				id: 3,
				name: 'Erik',
				class_id: 1,
				class_name: 'A',
				class_start_priority: 5,
				progress: null
			}),
			driver({
				id: 4,
				name: 'Liam',
				class_id: 2,
				class_name: 'N',
				class_start_priority: 1,
				progress: after(1, 510000)
			}),
			driver({
				id: 5,
				name: 'Mia',
				class_id: 2,
				class_name: 'N',
				class_start_priority: 1,
				progress: null
			})
		];
		const result = computeStartOrder(drivers);
		expect(result.map((d) => d.name)).toEqual(['Diana', 'Alice', 'Erik', 'Liam', 'Mia']);
	});

	it('does not mutate the input array', () => {
		const input: StartOrderDriver[] = [
			driver({ id: 1, name: 'Bob', class_start_priority: 1 }),
			driver({ id: 2, name: 'Alice', class_start_priority: 5 })
		];
		const snapshot = input.map((d) => d.id);
		computeStartOrder(input);
		expect(input.map((d) => d.id)).toEqual(snapshot);
	});
});

describe('nextClassBatch', () => {
	it('returns empty array for no drivers', () => {
		expect(nextClassBatch([])).toEqual([]);
	});

	it('returns only the leading class when multiple classes are queued', () => {
		const order = computeStartOrder([
			driver({ id: 1, name: 'Alice', class_id: 1, class_name: 'A', class_start_priority: 5 }),
			driver({ id: 2, name: 'Bob', class_id: 2, class_name: 'B', class_start_priority: 1 }),
			driver({ id: 3, name: 'Carol', class_id: 1, class_name: 'A', class_start_priority: 5 }),
			driver({ id: 4, name: 'Dan', class_id: 2, class_name: 'B', class_start_priority: 1 })
		]);
		expect(nextClassBatch(order).map((d) => d.name)).toEqual(['Alice', 'Carol']);
	});

	it('returns everything when only one class remains', () => {
		const order = computeStartOrder([
			driver({ id: 1, name: 'Alice', class_id: 1, class_name: 'A' }),
			driver({ id: 2, name: 'Bob', class_id: 1, class_name: 'A' })
		]);
		expect(nextClassBatch(order).map((d) => d.name)).toEqual(['Alice', 'Bob']);
	});
});
