import { z } from 'zod';

import { cooldownMs, databaseId, eventGateChoice } from './common';

const MAX_DRIVERS_PER_HEAT = 20;
const MAX_LAPS = 50;

export const rallycrossConfigSchema = eventGateChoice.extend({
	cooldown_ms: cooldownMs.optional(),
	max_per_heat: z.number().int().min(1).max(MAX_DRIVERS_PER_HEAT).optional(),
	required_laps: z.number().int().min(1).max(MAX_LAPS).optional()
});

const driverIds = z.array(databaseId).min(1);

export const heatCreateSchema = z.object({ driver_ids: driverIds });

/** Driver ids in finishing order; everyone else in the heat becomes DNF. */
export const heatManualCloseSchema = z.object({ finish_order: driverIds });
