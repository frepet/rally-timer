import { z } from 'zod';

import { MINUTE_MS } from '$lib/domain/common/duration';

const MAX_TAG_LENGTH = 50;
const MAX_COOLDOWN_MS = 10 * MINUTE_MS;

/** The largest number a PostgreSQL `INTEGER` holds, as id columns are. */
const MAX_ID = 2 ** 31 - 1;

/** A database id in a JSON body. */
export const databaseId = z.number().int().positive().max(MAX_ID);

/** A database id, as a JSON number or as text from a URL. */
export const idParam = z
	.union([
		z.number(),
		z
			.string()
			.regex(/^[1-9]\d*$/)
			.transform(Number)
	])
	.pipe(databaseId);

export const uuidParam = z.uuid();

/** Text that must hold something other than whitespace; stored without it at the ends. */
export function requiredText(maxLength: number): z.ZodString {
	return z.string().trim().min(1).max(maxLength);
}

export const tagText = requiredText(MAX_TAG_LENGTH);

export const cooldownMs = z.number().int().nonnegative().max(MAX_COOLDOWN_MS);

/** Whether to take the gate from the event or stage that holds it, instead of refusing. */
export const moveGate = z.boolean().optional();

/** The choice of the gate that times an event; null disconnects the current one. */
export const eventGateChoice = z.object({
	gate_id: uuidParam.nullable().optional(),
	move_gate: moveGate
});
export type EventGateChoice = z.infer<typeof eventGateChoice>;

const MAX_NAME_LENGTH = 100;
const MAX_TITLE_LENGTH = 200;

/** The name of a driver, class, relay team or gate. */
export const nameText = requiredText(MAX_NAME_LENGTH);

/** The name of an event or stage, which can be a whole phrase. */
export const titleText = requiredText(MAX_TITLE_LENGTH);
