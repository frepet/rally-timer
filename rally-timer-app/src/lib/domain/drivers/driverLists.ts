import { NO_VALUE } from '$lib/domain/common/duration';

export type ClassGroup<T> = { className: string; drivers: T[] };

/** Drivers in one group per class, classes by name and drivers by rating, best first. */
export function groupDriversByClass<T extends { class_name: string | null; rating: number }>(
	drivers: T[]
): ClassGroup<T>[] {
	const byClass = Map.groupBy(drivers, (driver) => driver.class_name ?? NO_VALUE);
	return [...byClass]
		.map(([className, members]) => ({
			className,
			drivers: members.sort((a, b) => b.rating - a.rating)
		}))
		.sort((a, b) => a.className.localeCompare(b.className));
}

/** Classes in the order they start, with how many drivers each has. */
export function classesInStartOrder<C extends { id: number; name: string; start_priority: number }>(
	classes: C[],
	drivers: { class_id: number }[]
): (C & { driver_count: number })[] {
	return classes
		.map((driverClass) => ({
			...driverClass,
			driver_count: drivers.filter((driver) => driver.class_id === driverClass.id).length
		}))
		.sort((a, b) => b.start_priority - a.start_priority || a.name.localeCompare(b.name));
}

/** Whose tag it is. */
export function driverNamesByTag(drivers: { name: string; tag: string }[]): Map<string, string> {
	return new Map(drivers.map((driver) => [driver.tag, driver.name]));
}
