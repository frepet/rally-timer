import { sum } from '$lib/domain/common/stats';

export type RankedDriverRally = {
	rally_id: string;
	rally_name: string;
	driver_uuid: string;
	driver_name: string;
	class_id: number;
	class_name: string;
	position: number;
	total_ms: number | null;
};

export type RallyPointsEntry = {
	rally_id: string;
	rally_name: string;
	points: number;
	position: number;
	total_ms: number | null;
};

export type DriverStanding = {
	driver_uuid: string;
	driver_name: string;
	class_id: number;
	class_name: string;
	total_points: number;
	rally_points: RallyPointsEntry[];
};

/** Championship standings, by class and then points. */
export function calculateStandings(
	ranked: RankedDriverRally[],
	getPoints: (position: number, totalDrivers: number) => number
): DriverStanding[] {
	const starters = Map.groupBy(ranked, (row) => `${row.rally_id}:${row.class_id}`);
	const pointsFor = (row: RankedDriverRally): number =>
		getPoints(row.position, starters.get(`${row.rally_id}:${row.class_id}`)?.length ?? 0);

	const standings = [...Map.groupBy(ranked, (row) => row.driver_uuid).values()].map((rallies) => {
		const [first] = rallies;
		const rally_points = rallies.map((row) => ({
			rally_id: row.rally_id,
			rally_name: row.rally_name,
			points: pointsFor(row),
			position: row.position,
			total_ms: row.total_ms
		}));
		return {
			driver_uuid: first.driver_uuid,
			driver_name: first.driver_name,
			class_id: first.class_id,
			class_name: first.class_name,
			total_points: sum(rally_points.map((entry) => entry.points)),
			rally_points
		};
	});
	return standings.sort(
		(a, b) => a.class_name.localeCompare(b.class_name) || b.total_points - a.total_points
	);
}

export function groupStandingsByClass(
	standings: DriverStanding[]
): Record<string, DriverStanding[]> {
	const byClass = Map.groupBy(standings, (standing) => standing.class_name);
	return Object.fromEntries([...byClass].sort(([a], [b]) => (a < b ? -1 : 1)));
}
