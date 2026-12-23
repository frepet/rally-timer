import type { RelayRace } from '$lib/domain/relay/race';

export type RelayConfig = {
	gate_id: string | null;
	cooldown_ms: number;
	required_laps: number;
	min_change_ms: number;
	started_at: number | null;
	closed_at: number | null;
};

export type RelayTeam = {
	id: number;
	name: string;
	color: string;
	members: { driver_id: number; driver_name: string }[];
};

/** `GET /api/relay` */
export type RelayState = RelayConfig & {
	gate_name: string | null;
	teams: RelayTeam[];
	race: RelayRace;
};
