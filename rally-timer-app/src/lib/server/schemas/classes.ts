import { z } from 'zod';

import { databaseInteger, nameText } from './common';

export const classCreateSchema = z.object({
	name: nameText,
	/** Classes with a higher priority start first. */
	start_priority: databaseInteger.default(0)
});

export const classUpdateSchema = z.object({
	name: nameText,
	start_priority: databaseInteger.optional()
});
export type ClassUpdate = z.infer<typeof classUpdateSchema>;
