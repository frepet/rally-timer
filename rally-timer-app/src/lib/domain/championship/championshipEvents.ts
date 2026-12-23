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
