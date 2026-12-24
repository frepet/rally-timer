import type { SubmittableEventType } from '$lib/domain/events/events';

export type ChampionshipEvent = {
	id: string;
	name: string;
	submitted_at: number;
	event_type: SubmittableEventType;
};

/** The events that award points; training sessions are only listed. */
export function championshipRounds(events: ChampionshipEvent[]): ChampionshipEvent[] {
	return events.filter((event) => event.event_type !== 'training');
}

/** The championship to open the page with: the asked for one, the default one or the first. */
export function initialChampionship<T extends { id: string; is_default: boolean }>(
	championships: T[],
	requestedId: string | null
): T | null {
	return (
		championships.find(({ id }) => id === requestedId) ??
		championships.find(({ is_default }) => is_default) ??
		championships.at(0) ??
		null
	);
}
