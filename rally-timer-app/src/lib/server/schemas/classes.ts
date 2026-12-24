import { z } from 'zod';

import { nameText } from './common';

const startPriority = z.number().int();

export const classCreateSchema = z.object({
	name: nameText,
	/** Classes with a higher priority start first. */
	start_priority: startPriority.default(0)
});

export const classUpdateSchema = z.object({
	name: nameText,
	start_priority: startPriority.optional()
});
export type ClassUpdate = z.infer<typeof classUpdateSchema>;
