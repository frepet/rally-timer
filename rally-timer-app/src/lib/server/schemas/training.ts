import { z } from 'zod';

import { cooldownMs, eventGateId } from './common';

export const trainingConfigSchema = z.object({
	gate_id: eventGateId.optional(),
	cooldown_ms: cooldownMs.optional()
});
