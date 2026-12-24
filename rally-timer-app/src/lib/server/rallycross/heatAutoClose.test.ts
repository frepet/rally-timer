import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RequestEvent } from '@sveltejs/kit';

import { POST as postGateEvent } from '../../../routes/api/gate-event/+server';
import { POST } from '../../../routes/api/gate-sync/+server';

// Real gate clients (uhf-gate sync_worker) upload every pass in batches via
// POST /api/gate-sync, so rallycross heat auto-close must happen there too —
// not only on the single-pass /api/gate-event endpoint.
//
// The DB is faked in memory and the tests assert the observable outcome
// (rallycross_heats.closed_at, stored passes) rather than which module or
// query shape performs the auto-close. Supported statements:
//   writes  INSERT INTO gate_events (gate_id, tag, timestamp, ...) — first 3 values
//           INSERT INTO gate_event_events (event_id, gate_event_id)
//           UPDATE rallycross_heats SET closed_at = ${ts} ...   (other writes are no-ops)
//   reads   any query naming rallycross_heat_entries -> the heat's entries
//           any query naming rallycross_heats         -> the running heat (if still open)
//           any query naming rallycross               -> the rallycross config row
//           any query naming gate_events (also via JOIN, e.g. FROM gate_event_events
//           JOIN gate_events) -> linked passes; honours `timestamp <= ${x}` and a
//           string[] tag filter
//           FROM gate_event_events WHERE gate_event_id -> the event the pass was linked to
//           FROM gate_assignments / events / gates -> fixed rows for the capture path
// A read that mixes gate_events with a rallycross table, or matches nothing,
// is recorded as unsupported and throws, so a misrouted lookup can never
// return [] silently (e.g. empty entries would vacuously "complete" a heat).
// If a correct fix trips "unsupported query", extend this fake to handle it —
// don't reshape correct SQL to fit the fake.

type Pass = { id: number; gate_id: string; tag: string; timestamp: number };

const fx = vi.hoisted(() => {
	const GATE = 'ce728083-32ee-4d99-b97c-437f8300971f';
	const EVENT_ID = 7;
	const START_MS = 1_000;
	const db = {
		passes: [] as Pass[],
		links: [] as { event_id: number; gate_event_id: number }[],
		heat: { id: 47, required_laps: 1, started_at: START_MS, closed_at: null as number | null },
		closeUpdates: [] as string[],
		unsupported: [] as string[],
		failRallycrossLookups: false,
		reset(): void {
			db.passes = [];
			db.links = [];
			db.heat = { id: 47, required_laps: 1, started_at: START_MS, closed_at: null };
			db.closeUpdates = [];
			db.unsupported = [];
			db.failRallycrossLookups = false;
		}
	};

	/** Value bound right after the template chunk matching `pattern`, if any. */
	function boundAfter(strings: readonly string[], values: unknown[], pattern: RegExp): unknown {
		const i = strings.findIndex((s, idx) => idx < values.length && pattern.test(s));
		return i === -1 ? undefined : values[i];
	}

	function unsupported(q: string): never {
		db.unsupported.push(q);
		throw new Error(`fake DB: unsupported query: ${q}`);
	}

	const sql = vi.fn(
		async (strings: TemplateStringsArray, ...values: unknown[]): Promise<unknown[]> => {
			// Column names, as in sql(COLUMNS), and not a query.
			if (!('raw' in strings)) return [];
			const q = strings.join('?').replace(/\s+/g, ' ').trim();

			if (/^INSERT INTO gate_events\b/i.test(q)) {
				const [gate_id, tag, ts] = values as [string, string, number];
				const timestamp = Number(ts);
				if (
					db.passes.some((p) => p.gate_id === gate_id && p.tag === tag && p.timestamp === timestamp)
				)
					return [];
				const row = { id: db.passes.length + 1, gate_id, tag, timestamp };
				db.passes.push(row);
				return [{ id: row.id }];
			}
			if (/^INSERT INTO gate_event_events\b/i.test(q)) {
				const [event_id, gate_event_id] = values as [number, number];
				db.links.push({ event_id, gate_event_id });
				return [];
			}
			if (/^UPDATE rallycross_heats SET closed_at\b/i.test(q)) {
				db.closeUpdates.push(q);
				const closedAt = boundAfter(strings, values, /closed_at\s*=\s*$/);
				if (db.heat.closed_at === null) db.heat.closed_at = Number(closedAt);
				return [];
			}
			if (/^(UPDATE|INSERT|DELETE)\b/i.test(q)) return [];

			const rallycross = /\brallycross(_heats|_heat_entries)?\b/.test(q);
			if (rallycross && /\bgate_events\b/.test(q)) unsupported(q);
			if (rallycross && db.failRallycrossLookups) throw new Error('rallycross lookup failed');
			if (/\brallycross_heat_entries\b/.test(q))
				return [
					{ driver_id: 1, tag: 'TAG-A', dnf: false },
					{ driver_id: 2, tag: 'TAG-B', dnf: false },
					{ driver_id: 3, tag: 'TAG-C', dnf: true }
				].map((e) => ({
					...e,
					driver_name: e.tag,
					class_name: 'A',
					ts_ms: START_MS,
					manual_position: null
				}));
			if (/\brallycross_heats\b/.test(q)) return db.heat.closed_at === null ? [{ ...db.heat }] : [];
			if (/\brallycross\b/.test(q)) return [{ event_id: EVENT_ID, gate_id: GATE, cooldown_ms: 0 }];

			if (/\bFROM gate_event_events WHERE gate_event_id\b/.test(q))
				return db.links.filter((l) => l.gate_event_id === values[0]);
			if (/\bgate_events\b/.test(q)) {
				const upTo = boundAfter(strings, values, /timestamp\s*<=\s*$/);
				const tags = values.find(
					(v): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string')
				);
				return db.passes
					.filter((p) => db.links.some((l) => l.gate_event_id === p.id))
					.filter((p) => upTo === undefined || p.timestamp <= Number(upTo))
					.filter((p) => !tags || tags.includes(p.tag))
					.sort((a, b) => a.timestamp - b.timestamp)
					.map((p) => ({ tag: p.tag, timestamp: p.timestamp }));
			}
			if (/\bFROM gate_assignments\b/.test(q))
				return [{ event_id: EVENT_ID, stage_id: null, assigned_at: 0, released_at: null }];
			if (/\bFROM events\b/.test(q))
				return [{ id: EVENT_ID, type: 'rallycross', name: 'RX', created_at: 0, is_locked: false }];
			if (/\bFROM gates\b/.test(q))
				return [{ id: GATE, stage_id: null, public_key: null, status: 'accepted' }];
			return unsupported(q);
		}
	);

	return { GATE, db, sql };
});

vi.mock('$lib/server/db', () => ({
	sql: Object.assign(fx.sql, {
		begin: async (fn: (tx: unknown) => Promise<unknown>) => fn(fx.sql)
	})
}));
vi.mock('$lib/server/auth/gateAuth', () => ({ requireGateCrypto: vi.fn(async () => undefined) }));
vi.mock('$lib/server/realtime/channels', () => ({
	gatePassChannel: { send: vi.fn(async () => undefined) }
}));

const { GATE, db } = fx;

function syncBatch(passes: [tag: string, timestamp_ms: number][]): Promise<Response> {
	const body = JSON.stringify({
		events: passes.map(([tag, timestamp_ms]) => ({ gate_id: GATE, tag, timestamp_ms }))
	});
	const request = new Request('http://localhost/api/gate-sync', { method: 'POST', body });
	return POST({ request } as RequestEvent);
}

function expectGuardedClose(): void {
	expect(db.closeUpdates.length).toBeGreaterThan(0);
	for (const q of db.closeUpdates) expect(q).toMatch(/closed_at IS NULL/);
}

beforeEach(() => {
	db.reset();
	fx.sql.mockClear();
});

afterEach(() => {
	expect(db.unsupported).toEqual([]);
	vi.restoreAllMocks();
});

describe('gate-sync rallycross heat auto-close', () => {
	it('control: single passes via /api/gate-event close the heat (validates the fake DB)', async () => {
		for (const [tag, timestamp_ms] of [
			['TAG-A', 2_000],
			['TAG-B', 3_000]
		] as const) {
			const body = JSON.stringify({ gate_id: GATE, tag, timestamp_ms });
			const request = new Request('http://localhost/api/gate-event', { method: 'POST', body });
			await postGateEvent({ request } as RequestEvent);
		}

		expect(db.heat.closed_at).toBe(3_000);
		expectGuardedClose();
	});

	it('closes the running heat at the pass that completes it, even with later passes in the batch', async () => {
		const res = await syncBatch([
			['TAG-A', 2_000], // A finishes
			['TAG-B', 3_000], // B finishes -> every non-DNF driver done
			['TAG-A', 4_000] // cool-down lap after the heat is already complete
		]);

		expect(res.status).toBe(200);
		expect(db.heat.closed_at).toBe(3_000);
		expectGuardedClose();
	});

	it('closes the heat when the completing pass arrives in a later batch', async () => {
		await syncBatch([['TAG-A', 2_000]]);
		expect(db.heat.closed_at).toBeNull();

		await syncBatch([['TAG-B', 3_000]]);
		expect(db.heat.closed_at).toBe(3_000);
		expectGuardedClose();
	});

	it('closes at the completion time when the batch is not in timestamp order', async () => {
		// The gate queue uploads in created_at order, not timestamp_ms order.
		const res = await syncBatch([
			['TAG-B', 3_000],
			['TAG-A', 2_000]
		]);

		expect(res.status).toBe(200);
		expect(db.heat.closed_at).toBe(3_000);
		expectGuardedClose();
	});

	it('closes at an already-stored pass when a late pass fills the gap before it', async () => {
		// Gates resend whole batches after a partial failure, so an earlier pass
		// can arrive after the pass that actually completes the heat.
		await syncBatch([['TAG-B', 3_000]]);
		expect(db.heat.closed_at).toBeNull();

		await syncBatch([['TAG-A', 2_000]]);
		expect(db.heat.closed_at).toBe(3_000);
		expectGuardedClose();
	});

	it('recovers a missed completion at the original completion time', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		vi.spyOn(console, 'warn').mockImplementation(() => undefined);

		db.failRallycrossLookups = true;
		await syncBatch([
			['TAG-A', 2_000],
			['TAG-B', 3_000] // completes the heat, but auto-close fails
		]);
		expect(db.heat.closed_at).toBeNull();

		db.failRallycrossLookups = false;
		await syncBatch([['TAG-A', 5_000]]); // extra pass by an already-finished driver
		expect(db.heat.closed_at).toBe(3_000);
		expectGuardedClose();
	});

	it('leaves the heat open while a racing driver has not finished', async () => {
		await syncBatch([
			['TAG-A', 2_000],
			['TAG-A', 4_000]
		]);

		expect(db.heat.closed_at).toBeNull();
	});

	it('still stores the whole batch when the auto-close lookup fails', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
		vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		db.failRallycrossLookups = true;

		const res = await syncBatch([
			['TAG-A', 2_000],
			['TAG-B', 3_000],
			['TAG-A', 4_000]
		]);

		expect(res.status).toBe(200);
		expect(await res.json()).toMatchObject({ stored: 3, failed: 0 });
		expect(db.passes.map((p) => [p.tag, p.timestamp])).toEqual([
			['TAG-A', 2_000],
			['TAG-B', 3_000],
			['TAG-A', 4_000]
		]);
		expect(db.links.map((l) => l.gate_event_id).sort((a, b) => a - b)).toEqual(
			db.passes.map((p) => p.id)
		);
		expect(db.heat.closed_at).toBeNull();
	});
});
