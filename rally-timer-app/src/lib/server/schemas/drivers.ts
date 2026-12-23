import { z } from 'zod';

import { idParam, requiredText, tagText } from './common';

const nameText = requiredText(100);

export const driverCreateSchema = z.object({ name: nameText, class_id: idParam, tag: tagText });

export const driverUpdateSchema = driverCreateSchema.extend({ active: z.boolean() }).partial();
export type DriverUpdate = z.infer<typeof driverUpdateSchema>;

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
