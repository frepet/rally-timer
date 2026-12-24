import type { HeatPassLog } from '$lib/contracts/rallycross';
import { heatPassStatuses } from '$lib/domain/rallycross/countedPasses';
import { requireHeatEvent } from '$lib/server/events/eventContext';

import { fetchRallycrossConfig } from './configQueries';
import { fetchHeat } from './heatQueries';
import { fetchTimedEntries } from './heatResultQueries';

/** Every gate pass of the heat, including those that did not count, to explain its result. */
export async function fetchHeatPassLog(heatId: number): Promise<HeatPassLog> {
	const event = await requireHeatEvent(heatId);
	const heat = await fetchHeat(heatId);
	const config = await fetchRallycrossConfig(event.id);
	const entries = await fetchTimedEntries(heat, event.id);
	const passes = heatPassStatuses(entries, heat.required_laps, config.cooldown_ms);
	return {
		heat: { ...heat, event_id: event.id },
		cooldown_ms: config.cooldown_ms,
		gate_configured: config.gate_id !== null,
		drivers: entries.map(({ driver_id, driver_name, class_name, tag }) => ({
			driver_id,
			driver_name,
			class_name,
			tag,
			passes: passes.get(driver_id) ?? []
		}))
	};
}
