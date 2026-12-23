import { z } from 'zod';

import { EVENT_TYPES } from '$lib/domain/events/events';

import { requiredText } from './common';

const nameText = requiredText(200);

export const eventCreateSchema = z.object({ name: nameText, type: z.enum(EVENT_TYPES) });

export const eventUpdateSchema = z.object({
	name: nameText.optional(),
	is_locked: z.boolean().optional()
});
export type EventUpdate = z.infer<typeof eventUpdateSchema>;

export const participantsSchema = z.object({ driver_ids: z.array(z.number().int().positive()) });

export const submittedRallyUpdateSchema = z.object({ name: nameText });
