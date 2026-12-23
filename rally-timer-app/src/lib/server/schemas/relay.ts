import { z } from 'zod';

import { DAY_MS } from '$lib/domain/common/duration';

import { cooldownMs, eventGateId, requiredText } from './common';

const MAX_LAPS = 100_000;

export const relayConfigSchema = z.object({
	gate_id: eventGateId.optional(),
	cooldown_ms: cooldownMs.optional(),
	required_laps: z.number().int().min(1).max(MAX_LAPS).optional(),
	min_change_ms: z.number().int().nonnegative().max(DAY_MS).optional()
});

export const relayTeamSchema = z.object({
	name: requiredText(100),
	color: z
		.string()
		.regex(/^#[0-9a-fA-F]{6}$/)
		.toLowerCase()
});

export const relayTeamUpdateSchema = relayTeamSchema.partial();

/** `team_id` null takes the driver out of their team. */
export const relayMemberSchema = z.object({
	driver_id: z.number().int().positive(),
	team_id: z.number().int().positive().nullable()
});
