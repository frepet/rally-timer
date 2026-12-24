import { expect, it } from 'vitest';

import { NO_VALUE } from '$lib/domain/common/duration';

import { classesInStartOrder, driverNamesByTag, groupDriversByClass } from './driverLists';

it('groups drivers by class name, the best rated first', () => {
	const driver = (name: string, class_name: string | null, rating: number) => ({
		name,
		class_name,
		rating
	});
	const groups = groupDriversByClass([
		driver('Low', 'B', 900),
		driver('High', 'B', 1100),
		driver('None', null, 1000),
		driver('Only', 'A', 1000)
	]);
	expect(groups.map((group) => [group.className, group.drivers.map((d) => d.name)])).toEqual(
		[
			[NO_VALUE, ['None']],
			['A', ['Only']],
			['B', ['High', 'Low']]
		].sort(([a], [b]) => (a as string).localeCompare(b as string))
	);
});

it('lists classes by priority and then name, with their number of drivers', () => {
	const classes = [
		{ id: 1, name: 'C', start_priority: 0 },
		{ id: 2, name: 'B', start_priority: 5 },
		{ id: 3, name: 'A', start_priority: 0 }
	];
	const drivers = [{ class_id: 1 }, { class_id: 2 }, { class_id: 1 }];
	expect(classesInStartOrder(classes, drivers).map((c) => [c.name, c.driver_count])).toEqual([
		['B', 1],
		['A', 0],
		['C', 2]
	]);
});

it('finds the driver of a tag', () => {
	const names = driverNamesByTag([{ name: 'Alice', tag: 'AA' }]);
	expect(names.get('AA')).toBe('Alice');
	expect(names.get('BB')).toBeUndefined();
});
