import { z } from 'zod';

import { cooldownMs, eventGateChoice } from './common';

export const trainingConfigSchema = z.object({
	...eventGateChoice,
	cooldown_ms: cooldownMs.optional()
});
