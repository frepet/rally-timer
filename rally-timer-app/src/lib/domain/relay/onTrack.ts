import type { RelayDriverStats, RelayStanding } from './race';

/** Who drives for the team right now; null before their first pass and after their race. */
export function driverOnTrack(team: RelayStanding): RelayDriverStats | null {
	if (team.finished || team.dnf) return null;
	return team.drivers.find((driver) => driver.driver_id === team.current_driver_id) ?? null;
}
