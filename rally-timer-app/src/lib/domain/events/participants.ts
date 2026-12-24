/** Drivers whose name or class contains the query. */
export function filterDrivers<T extends { name: string; class_name?: string | null }>(
	drivers: T[],
	query: string
): T[] {
	const normalized = query.trim().toLowerCase();
	return drivers.filter(
		(driver) =>
			driver.name.toLowerCase().includes(normalized) ||
			(driver.class_name ?? '').toLowerCase().includes(normalized)
	);
}
