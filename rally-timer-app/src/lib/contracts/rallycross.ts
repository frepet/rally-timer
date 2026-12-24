import type { PassStatus } from '$lib/domain/rallycross/countedPasses';
import type { HeatResult } from '$lib/domain/rallycross/heat';
import type { HeatCandidate } from '$lib/domain/rallycross/heatCandidates';

export type RallycrossConfig = {
	gate_id: string | null;
	cooldown_ms: number;
	started_at: number | null;
	max_per_heat: number;
	required_laps: number;
};

export type Heat = {
	id: number;
	number: number;
	required_laps: number;
	started_at: number | null;
	closed_at: number | null;
};

export type HeatSummary = Heat & { drivers: { id: number; name: string }[] };

/** `GET /api/rallycross` */
export type RallycrossState = RallycrossConfig & {
	gate_name: string | null;
	heats: HeatSummary[];
	/** The heat that is started but not closed. */
	active_heat: Heat | null;
};

/** `GET /api/rallycross/live` */
export type LiveHeatResponse = { heat: Heat | null; results: HeatResult[] };

/** `GET /api/rallycross/suggest-heat` */
export type HeatSuggestions = {
	/** Driver ids per suggested heat. */
	groups: number[][];
	/** Everyone who can be put in a heat. */
	candidates: HeatCandidate[];
};

/** Every gate pass of one heat, driver by driver, and what became of it. */
export type HeatPassLog = {
	heat: Heat & { event_id: number };
	cooldown_ms: number;
	gate_configured: boolean;
	drivers: {
		driver_id: number;
		driver_name: string;
		class_name: string;
		tag: string;
		passes: { timestamp: number; status: PassStatus }[];
	}[];
};
