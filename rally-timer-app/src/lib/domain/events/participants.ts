/** The ids taking part after switching one driver on or off. */
export function participantIdsAfterToggle(
	drivers: { id: number; active: boolean }[],
	id: number,
	active: boolean
): number[] {
	return drivers.filter((d) => (d.id === id ? active : d.active)).map((d) => d.id);
}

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
