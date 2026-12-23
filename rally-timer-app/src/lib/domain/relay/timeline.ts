import { filterByCooldown } from '$lib/domain/common/passes';

import type { RelayCrossing, RelayLap, RelayPass, RelayRules, RelayTeamInput } from './race';

export type TeamTimeline = { laps: RelayLap[]; crossings: RelayCrossing[] };

/**
 * Every accepted lap and every crossing for one team, before the chequered
 * flag is applied. Passes outside [started_at, closed_at] and passes from tags
 * outside the team are ignored.
 */
export function teamTimeline(
	team: RelayTeamInput,
	passes: RelayPass[],
	rules: RelayRules
): TeamTimeline {
	const driverByTag = new Map(team.members.map((m) => [m.tag, m.driver_id]));
	const teamPasses = passes.flatMap(({ tag, timestamp }) => {
		const driver_id = driverByTag.get(tag);
		const inRace =
			timestamp >= rules.started_at && (rules.closed_at === null || timestamp <= rules.closed_at);
		return driver_id !== undefined && inRace ? [{ driver_id, timestamp }] : [];
	});
	const reads = [...Map.groupBy(teamPasses, (pass) => pass.driver_id).values()]
		.flatMap((own) => filterByCooldown(own, rules.cooldown_ms, (pass) => pass.timestamp))
		.sort((a, b) => a.timestamp - b.timestamp || a.driver_id - b.driver_id);

	const laps: RelayLap[] = [];
	const crossings: RelayCrossing[] = [];
	let active: number | null = null;
	// The team's last accepted crossing: where the current lap started, and
	// what the change window is measured from.
	let lastAccepted = rules.started_at;

	for (const read of reads) {
		if (active === null || read.driver_id === active) {
			laps.push({
				driver_id: read.driver_id,
				start_ms: lastAccepted,
				end_ms: read.timestamp,
				lap_ms: read.timestamp - lastAccepted,
				out_lap: active === null
			});
			crossings.push({ ...read, kind: 'lap' });
			active = read.driver_id;
			lastAccepted = read.timestamp;
		} else if (read.timestamp - lastAccepted < rules.min_change_ms) {
			crossings.push({ ...read, kind: 'nullified' });
		} else {
			crossings.push({ ...read, kind: 'stint_start' });
			active = read.driver_id;
			lastAccepted = read.timestamp;
		}
	}
	return { laps, crossings };
}
