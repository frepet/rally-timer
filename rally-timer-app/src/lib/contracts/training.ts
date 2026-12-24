import type { TrainingDriverResult } from '$lib/domain/training/training';

export type TrainingConfig = {
	gate_id: string | null;
	cooldown_ms: number;
	/** Passes before this belong to an earlier, cleared session. */
	started_at: number | null;
};

/** `GET /api/training` */
export type TrainingState = TrainingConfig & {
	gate_name: string | null;
	drivers: TrainingDriverResult[];
};
