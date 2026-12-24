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

/**
 * Championship standings, by class and then points. `ranked` has the oldest event
 * first: a driver who changed class or name is listed as in their latest event.
 */
export function calculateStandings(
	ranked: RankedDriverRally[],
	getPoints: (position: number, totalDrivers: number) => number
): DriverStanding[] {
	const starters = Map.groupBy(ranked, (row) => `${row.rally_id}:${row.class_id}`);
	const pointsFor = (row: RankedDriverRally): number =>
		getPoints(row.position, starters.get(`${row.rally_id}:${row.class_id}`)?.length ?? 0);

	const standings = [...Map.groupBy(ranked, (row) => row.driver_uuid).values()].map((rallies) => {
		const latest = rallies[rallies.length - 1];
		const rally_points = rallies.map((row) => ({
			rally_id: row.rally_id,
			rally_name: row.rally_name,
			points: pointsFor(row),
			position: row.position,
			total_ms: row.total_ms
		}));
		return {
			driver_uuid: latest.driver_uuid,
			driver_name: latest.driver_name,
			class_id: latest.class_id,
			class_name: latest.class_name,
			total_points: sum(rally_points.map((entry) => entry.points)),
			rally_points
		};
	});
	return standings.sort(
		(a, b) =>
			a.class_name.localeCompare(b.class_name) ||
			b.total_points - a.total_points ||
			a.driver_name.localeCompare(b.driver_name) ||
			a.driver_uuid.localeCompare(b.driver_uuid)
	);
}

export type ClassStandings<T> = { className: string; standings: T[] };

/** The standings of each class, classes by name. */
export function groupStandingsByClass<T extends { class_name: string }>(
	standings: T[]
): ClassStandings<T>[] {
	return [...Map.groupBy(standings, (standing) => standing.class_name)]
		.map(([className, members]) => ({ className, standings: members }))
		.sort((a, b) => a.className.localeCompare(b.className));
}
