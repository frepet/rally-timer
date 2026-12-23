type DriverProgress = { driver_id: number; lap_count: number; last_pass_ms: number | null };

export type NewPassKind = 'lap' | 'clock_start';

/**
 * What has happened between two versions of a leaderboard: one entry for every
 * driver with a new pass, telling whether it completed a lap. Drivers who were
 * not on the earlier leaderboard are left out.
 */
export function newPasses(before: DriverProgress[], after: DriverProgress[]): NewPassKind[] {
	const earlier = new Map(before.map((driver) => [driver.driver_id, driver]));
	return after.flatMap((driver): NewPassKind[] => {
		const previous = earlier.get(driver.driver_id);
		if (!previous || driver.last_pass_ms === null) return [];
		if (driver.last_pass_ms === previous.last_pass_ms) return [];
		return [driver.lap_count > previous.lap_count ? 'lap' : 'clock_start'];
	});
}
