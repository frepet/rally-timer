type DriverProgress = { driver_id: number; lap_count: number };

export type NewPassKind = 'lap' | 'clock_start';

/**
 * What has happened since an earlier leaderboard: one entry for every driver
 * who has completed a lap or come onto the list, as they do with the pass that
 * starts their clock. Other passes, such as double reads, don't count. Nothing
 * is new while there is no earlier leaderboard.
 */
export function newPasses(before: DriverProgress[] | null, after: DriverProgress[]): NewPassKind[] {
	if (before === null) return [];
	const earlierLaps = new Map(before.map((driver) => [driver.driver_id, driver.lap_count]));
	return after.flatMap(({ driver_id, lap_count }): NewPassKind[] => {
		if (lap_count > (earlierLaps.get(driver_id) ?? 0)) return ['lap'];
		return earlierLaps.has(driver_id) ? [] : ['clock_start'];
	});
}
