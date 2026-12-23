import { describe, expect, it } from 'vitest';

import { filterEvents, selectHomepageEvent, sortEvents } from './eventList';
import type { AppEvent } from './events';

const event = (id: number, type: AppEvent['type'] = 'rally', created_at = id): AppEvent => ({
	id,
	type,
	name: `Event ${id}`,
	created_at,
	is_locked: false
});

describe('homepage selection', () => {
	it('honors selected event before creation time', () =>
		expect(selectHomepageEvent([event(1), event(2)], 1)?.id).toBe(1));
	it('uses newest event when unselected or selected event is absent', () => {
		expect(selectHomepageEvent([event(2), event(1), event(3)], null)?.id).toBe(3);
		expect(selectHomepageEvent([event(1), event(2)], 99)?.id).toBe(2);
	});
	it('breaks timestamp ties by id and handles empty lists', () => {
		expect(selectHomepageEvent([event(1, 'rally', 1), event(2, 'training', 1)], null)?.id).toBe(2);
		expect(selectHomepageEvent([], null)).toBeNull();
	});
});

describe('event lists', () => {
	const events = [
		{ ...event(1), name: 'Höstrallyt' },
		{ ...event(2), name: 'Rallycross Knutby' }
	];

	it('sorts newest first without mutating the input', () => {
		expect(sortEvents(events).map((e) => e.id)).toEqual([2, 1]);
		expect(events[0].id).toBe(1);
	});

	it('filters by name without changing the order', () => {
		expect(filterEvents(events, ' rally ')).toEqual(events);
		expect(filterEvents(events, 'KNUTBY').map((e) => e.id)).toEqual([2]);
		expect(filterEvents(events, '')).toBe(events);
	});
});
