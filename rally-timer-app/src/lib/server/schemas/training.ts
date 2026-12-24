import { cooldownMs, eventGateChoice } from './common';

export const trainingConfigSchema = eventGateChoice.extend({
	cooldown_ms: cooldownMs.optional()
});
