import { z } from 'zod';

import { requiredText, uuidParam } from './common';

export const championshipSchema = z.object({ name: requiredText(120) });

// The submitted result is named after the event itself; a `name` sent by
// older clients is stripped by zod and ignored.
export const submitEventSchema = z.object({ championship_ids: z.array(uuidParam).min(1) });
