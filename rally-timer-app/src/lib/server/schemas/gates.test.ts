import { describe, expect, it } from 'vitest';

import { gateSyncSchema } from './gates';

const UUID = '11111111-2222-4333-8444-555555555555';

function makeEvents(n: number) {
	return Array.from({ length: n }, (_, i) => ({
		gate_id: UUID,
		timestamp_ms: 1000 + i,
		tag: `T${i}`
	}));
}

describe('gateSyncSchema', () => {
	it('accepts a reasonable batch', () => {
		expect(gateSyncSchema.safeParse({ events: makeEvents(50) }).success).toBe(true);
	});

	it('rejects an oversized batch (DoS guard)', () => {
		// An unbounded events array lets an unauthenticated client flood the DB
		// and every SSE client in one request.
		expect(gateSyncSchema.safeParse({ events: makeEvents(5000) }).success).toBe(false);
	});
});
