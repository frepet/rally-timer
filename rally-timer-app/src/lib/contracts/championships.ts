import type { ChampionshipEvent } from '$lib/domain/championships/championshipEvents';

/** `GET /api/championship` */
export type Championship = { id: string; name: string; created_at: number; is_default: boolean };

/** `GET /api/championship/[id]`: the championship with its submitted events, oldest first. */
export type ChampionshipDetail = {
	id: string;
	name: string;
	created_at: number;
	rallies: ChampionshipEvent[];
};

/** Body of every submit endpoint; the result is named after the event itself. */
export type SubmitEventRequest = { championship_ids: string[] };
