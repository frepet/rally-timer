import { z } from 'zod';

import { databaseInteger, idParam, moveGate, nameText, tagText, uuidParam } from './common';

// Bounded so that a client cannot flood the database and every live result
// page with one request. Readers send at most 50 at a time.
const MAX_SYNC_BATCH = 1000;
// What a reader calls itself, which may be empty.
const MAX_REPORTED_NAME_LENGTH = 100;
const MAX_PUBLIC_KEY_LENGTH = 2000;

export const gateRegisterSchema = z.object({
	id: uuidParam,
	name: z.string().max(MAX_REPORTED_NAME_LENGTH).optional(),
	public_key: z.string().max(MAX_PUBLIC_KEY_LENGTH)
});
export type GateRegistration = z.infer<typeof gateRegisterSchema>;

export const gatePassSchema = z.object({
	gate_id: uuidParam,
	timestamp_ms: z.number().int().nonnegative(),
	tag: tagText,
	rssi: databaseInteger.optional()
});
export type GatePass = z.infer<typeof gatePassSchema>;

export const gateSyncSchema = z.object({ events: z.array(gatePassSchema).max(MAX_SYNC_BATCH) });

export const gateUpdateSchema = z.object({
	stage_id: idParam.nullable().optional(),
	move_gate: moveGate,
	name: nameText.nullable().optional(),
	status: z.enum(['accepted', 'rejected']).optional()
});
