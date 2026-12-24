import { z } from 'zod';

import { DAY_MS } from '$lib/domain/common/duration';

import { databaseId, idParam, tagText, titleText } from './common';

const MAX_START_DELAY_S = 600;
const DEFAULT_LEAD_IN_S = 10;

export const stageSchema = z.object({ name: titleText });

export const stageStartSchema = z.object({
	gap_seconds: z.number().positive().max(MAX_START_DELAY_S),
	lead_in_seconds: z.number().nonnegative().max(MAX_START_DELAY_S).default(DEFAULT_LEAD_IN_S),
	whole_class: z.boolean().default(false)
});

const timestampMs = z.number().int().positive();

export const startCreateSchema = z.object({
	stage_id: idParam,
	driver_id: idParam,
	ts_ms: timestampMs.optional()
});

export const startUpdateSchema = z.object({ timestamp: timestampMs });

export const finishUpdateSchema = z
	.object({
		timestamp: timestampMs.optional(),
		penalty_ms: z.number().nonnegative().max(DAY_MS).transform(Math.round).optional()
	})
	.refine((v) => v.timestamp !== undefined || v.penalty_ms !== undefined, {
		message: 'timestamp or penalty_ms required'
	});
export type FinishUpdate = z.infer<typeof finishUpdateSchema>;

export const fixDnfSchema = z.object({
	driver_tag: tagText,
	stage_id: databaseId
});
