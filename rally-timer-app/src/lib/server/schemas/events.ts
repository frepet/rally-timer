import { z } from 'zod';

import { EVENT_TYPES } from '$lib/domain/events/events';

import { titleText } from './common';

export const eventCreateSchema = z.object({ name: titleText, type: z.enum(EVENT_TYPES) });

export const eventUpdateSchema = z.object({
	name: titleText.optional(),
	is_locked: z.boolean().optional()
});
export type EventUpdate = z.infer<typeof eventUpdateSchema>;

export const participantsSchema = z.object({ driver_ids: z.array(z.number().int().positive()) });

export const submittedRallyUpdateSchema = z.object({ name: titleText });
