import { describe, expect, it } from 'vitest';

import {
	type ChampionshipEvent,
	championshipRounds,
	initialChampionship
} from './championshipEvents';

const event = (id: string, event_type: ChampionshipEvent['event_type']): ChampionshipEvent => ({
	id,
	name: id,
	submitted_at: 1,
	event_type
});

describe('championship event presentation', () => {
	it('keeps practices in the event list but excludes them from standings columns', () => {
		const events = [event('rally', 'rally'), event('practice', 'training')];
		expect(events).toHaveLength(2);
		expect(championshipRounds(events).map((entry) => entry.id)).toEqual(['rally']);
	});

	it('keeps rallycross rounds in standings', () => {
		expect(championshipRounds([event('rx', 'rallycross')])).toHaveLength(1);
	});
});

it('opens the requested championship, else the default, else the first', () => {
	const first = { id: 'a', is_default: false };
	const standard = { id: 'b', is_default: true };
	const other = { id: 'c', is_default: false };
	const all = [first, standard, other];
	expect(initialChampionship(all, 'c')).toBe(other);
	expect(initialChampionship(all, 'gone')).toBe(standard);
	expect(initialChampionship([first, other], null)).toBe(first);
	expect(initialChampionship([], null)).toBeNull();
});
