import type { TrainingDriverInput, TrainingPass } from '$lib/domain/training/training';
import { sql } from '$lib/server/db';

export type TrainingConfig = {
	gate_id: string | null;
	cooldown_ms: number;
	started_at: number | null;
};

export async function fetchTrainingConfig(
	eventId: number,
	tx: typeof sql = sql
): Promise<TrainingConfig> {
	const [row] = await tx<TrainingConfig[]>`
		SELECT gate_id, cooldown_ms, started_at FROM training WHERE event_id = ${eventId}
	`;
	if (!row) throw new Error('Training row missing');
	return {
		gate_id: row.gate_id,
		cooldown_ms: row.cooldown_ms,
		started_at: row.started_at !== null ? Number(row.started_at) : null
	};
}

// Loads every gate pass at the configured training gate since started_at,
// joined to drivers (by tag), and shapes them into per-driver inputs ready
// for the domain functions. Training is open to every known driver; event
// participation does not apply. Passes without a known driver are skipped.
export async function fetchTrainingDriverInputs(
	cfg: TrainingConfig,
	eventId: number,
	tx: typeof sql = sql
): Promise<TrainingDriverInput[]> {
	if (cfg.started_at === null) return [];

	type PassRow = {
		gate_event_id: number;
		timestamp: string;
		tag: string;
		rssi: number | null;
		driver_id: number | null;
		driver_name: string | null;
		class_id: number | null;
		class_name: string | null;
	};

	const rows = await tx<PassRow[]>`
		SELECT ge.id        AS gate_event_id,
		       ge.timestamp AS timestamp,
		       ge.tag       AS tag,
		       ge.rssi      AS rssi,
		       d.id         AS driver_id,
		       d.name       AS driver_name,
		       d.class_id   AS class_id,
		       c.name       AS class_name
		FROM gate_events ge
		JOIN gate_event_events gee ON gee.gate_event_id = ge.id
		JOIN drivers d ON d.tag = ge.tag
		LEFT JOIN classes c ON c.id = d.class_id
		WHERE gee.event_id = ${eventId}
		  AND ge.timestamp >= ${cfg.started_at}
		ORDER BY ge.timestamp ASC
	`;

	const byDriver = new Map<number, TrainingDriverInput>();
	for (const r of rows) {
		if (r.driver_id === null) continue;
		let input = byDriver.get(r.driver_id);
		if (!input) {
			input = {
				driver_id: r.driver_id,
				driver_name: r.driver_name ?? '—',
				class_id: r.class_id,
				class_name: r.class_name,
				tag: r.tag,
				passes: []
			};
			byDriver.set(r.driver_id, input);
		}
		const p: TrainingPass = {
			gate_event_id: r.gate_event_id,
			timestamp: Number(r.timestamp),
			rssi: r.rssi
		};
		input.passes.push(p);
	}
	return [...byDriver.values()];
}
