import type { HeatPassLog } from '$lib/contracts/rallycross';
import { markCountedPasses } from '$lib/domain/rallycross/countedPasses';
import { requireHeatEvent } from '$lib/server/events/eventContext';
import { fetchPassesByTag } from '$lib/server/gates/passQueries';

import { fetchRallycrossConfig } from './configQueries';
import { fetchHeat, fetchHeatEntries } from './heatQueries';

/** Every gate pass of the heat, including those that did not count, to explain its result. */
export async function fetchHeatPassLog(heatId: number): Promise<HeatPassLog> {
	const event = await requireHeatEvent(heatId);
	const heat = await fetchHeat(heatId);
	const config = await fetchRallycrossConfig(event.id);
	const entries = await fetchHeatEntries(heatId);
	const passes =
		heat.started_at === null
			? new Map<string, number[]>()
			: await fetchPassesByTag({
					eventId: event.id,
					tags: entries.map((entry) => entry.tag),
					fromMs: heat.started_at,
					untilMs: heat.closed_at
				});
	return {
		heat: { ...heat, event_id: event.id },
		cooldown_ms: config.cooldown_ms,
		gate_configured: config.gate_id !== null,
		drivers: entries.map(({ driver_id, driver_name, class_name, tag }) => ({
			driver_id,
			driver_name,
			class_name,
			tag,
			passes: markCountedPasses(passes.get(tag) ?? [], heat.required_laps, config.cooldown_ms)
		}))
	};
}
