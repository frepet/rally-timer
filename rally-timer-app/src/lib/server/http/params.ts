import { idParam, uuidParam } from '$lib/server/schemas/common';

import { parseInput } from './body';

/** A numeric id from the URL, or a 400. */
export function requireId(value: string | null | undefined, message = 'Invalid id'): number {
	return parseInput(idParam, value, message);
}

/** A uuid from the URL, or a 400. */
export function requireUuid(value: string | undefined, message = 'Invalid id'): string {
	return parseInput(uuidParam, value, message);
}
