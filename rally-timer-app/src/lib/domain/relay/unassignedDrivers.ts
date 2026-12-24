/** Event participants not placed in any team (their crossings never count). */
export function unassignedDrivers<T extends { id: number; active: boolean }>(
	drivers: T[],
	teams: { members: { driver_id: number }[] }[]
): T[] {
	const placed = new Set(teams.flatMap((t) => t.members.map((m) => m.driver_id)));
	return drivers.filter((d) => d.active && !placed.has(d.id));
}
