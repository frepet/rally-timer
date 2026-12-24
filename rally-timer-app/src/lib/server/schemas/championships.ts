import { z } from 'zod';

import { requiredText, titleText, uuidParam } from './common';

const MAX_NAME_LENGTH = 120;

export const championshipSchema = z.object({ name: requiredText(MAX_NAME_LENGTH) });

// The submitted result is named after the event itself; a `name` sent by
// older clients is stripped by zod and ignored.
export const submitEventSchema = z.object({ championship_ids: z.array(uuidParam).min(1) });

/** Renames a submitted event. */
export const submittedRallyUpdateSchema = z.object({ name: titleText });
