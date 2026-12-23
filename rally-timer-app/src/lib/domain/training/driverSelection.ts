/** The drivers picked in the chart's legend; an empty selection shows everyone. */
export type DriverSelection = number[];

export function isShown(selection: DriverSelection, driverId: number): boolean {
	return selection.length === 0 || selection.includes(driverId);
}

/** The first pick isolates a driver, more picks add to it, and unpicking the last shows all again. */
export function togglePicked(selection: DriverSelection, driverId: number): DriverSelection {
	return selection.includes(driverId)
		? selection.filter((id) => id !== driverId)
		: [...selection, driverId];
}
