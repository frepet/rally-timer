import type { HeatEntry } from './heat';
import { buildHeatLeaderboard } from './heatResults';

/** A heat is complete once every racing driver has taken the chequered flag. */
export function heatIsComplete(
	entries: { tag: string; ts_ms: number; dnf: boolean }[],
	passes: { tag: string; timestamp: number }[],
	requiredLaps: number,
	cooldownMs: number
): boolean {
	const heatEntries: HeatEntry[] = entries.map((e, i) => ({
		driver_id: i,
		driver_name: e.tag,
		class_id: 0,
		class_name: '',
		tag: e.tag,
		ts_ms: Number(e.ts_ms),
		dnf: e.dnf,
		dnf_time_ms: null,
		passes: passes
			.filter((p) => p.tag === e.tag && Number(p.timestamp) >= Number(e.ts_ms))
			.map((p) => Number(p.timestamp)),
		manual_position: null
	}));
	return buildHeatLeaderboard(heatEntries, 0, requiredLaps, cooldownMs)
		.filter((r) => !r.dnf)
		.every((r) => r.finished);
}
