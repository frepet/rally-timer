import { z } from 'zod';

import { idParam, nameText, tagText } from './common';

export const driverCreateSchema = z.object({ name: nameText, class_id: idParam, tag: tagText });

export const driverUpdateSchema = driverCreateSchema.extend({ active: z.boolean() }).partial();
export type DriverUpdate = z.infer<typeof driverUpdateSchema>;
