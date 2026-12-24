import type { DriverClass } from '$lib/contracts/drivers';

const STORAGE_KEY = 'rally:lastClassId';

/** The class of the driver added last, as many of a class are often added in a row. */
export function lastUsedClass(classes: DriverClass[]): number | null {
	const stored = Number(localStorage.getItem(STORAGE_KEY));
	return classes.find((driverClass) => driverClass.id === stored)?.id ?? null;
}

export function rememberUsedClass(classId: number): void {
	localStorage.setItem(STORAGE_KEY, String(classId));
}
