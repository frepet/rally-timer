import { z } from 'zod';

import { idParam, nameText, tagText } from './common';

export const driverCreateSchema = z.object({ name: nameText, class_id: idParam, tag: tagText });

export const driverUpdateSchema = driverCreateSchema.partial().extend({
	/** With a new tag: the times driven with the old one stay the driver's. */
	keep_times: z.boolean().default(false)
});
export type DriverUpdate = z.infer<typeof driverUpdateSchema>;
