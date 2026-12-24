import type { ChampionshipEvent } from '$lib/domain/championships/championshipEvents';
import type { TrainingDriverResult } from '$lib/domain/training/training';

/** One stage or heat result, stored as a snapshot when the event was submitted. */
export type SubmittedResult = {
	driver_uuid: string;
	driver_name: string;
	class_id: number;
	class_name: string;
	stage_name: string;
	stage_order: number;
	elapsed_ms: number | null;
	best_lap_ms: number | null;
	dnf: boolean;
	synthetic: boolean;
	heat_position: number | null;
	lap_times_ms: number[] | null;
};

export type SubmittedDriverRating = {
	driver_uuid: string;
	driver_name: string;
	rating_before: number;
	rating_after: number;
};

/** `GET /api/submitted-rally/[id]`, for every type of event */
export type SubmittedRallyDetail = ChampionshipEvent & {
	championships: { id: string; name: string }[];
	results: SubmittedResult[];
	driver_ratings: SubmittedDriverRating[];
	training_results: TrainingDriverResult[];
};
