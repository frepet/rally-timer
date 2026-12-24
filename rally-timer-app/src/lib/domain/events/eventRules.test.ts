import { describe, expect, it } from 'vitest';

import {
	eventDeleteError,
	eventLockError,
	eventReadyToSubmit,
	eventRenameError,
	eventSubmissionError,
	trainingSubmissionError
} from './eventRules';
import type { AppEvent } from './events';

const event = (id: number, type: AppEvent['type'] = 'rally', created_at = id): AppEvent => ({
	id,
	type,
	name: `Event ${id}`,
	created_at,
	is_locked: false
});

describe('event lifecycle', () => {
	it('training is only locked by submitting it', () => {
		expect(eventLockError(event(1, 'training'), true)).toBeTruthy();
	});
	it('training submission requires laps and a released gate', () => {
		expect(trainingSubmissionError(true, 2)).toBeTruthy();
		expect(trainingSubmissionError(false, 0)).toBeTruthy();
		expect(trainingSubmissionError(false, 2)).toBeNull();
	});
	it('submission requires closed stages and released gates', () => {
		expect(eventSubmissionError([false], false)).toBeTruthy();
		expect(eventSubmissionError([true], true)).toBeTruthy();
		expect(eventSubmissionError([true, true], false)).toBeNull();
	});
	it('a locked event can be unlocked', () => {
		expect(eventLockError({ ...event(1), is_locked: true }, false)).toBeNull();
	});
	it('empty events cannot submit', () => expect(eventSubmissionError([], false)).toBeTruthy());
});

it('manual locking requires releasing gates but permits an empty event', () => {
	expect(eventLockError(event(1), true, true)).toBeTruthy();
	expect(eventLockError(event(1), true, false)).toBeNull();
	expect(eventLockError(event(1), false, true)).toBeNull();
});

it('a locked event can only be renamed by a change that also unlocks it', () => {
	const locked = { ...event(1), is_locked: true };
	expect(eventRenameError(locked, true)).toBeTruthy();
	expect(eventRenameError(locked, false)).toBeNull();
	expect(eventRenameError(event(1), true)).toBeNull();
});

describe('event deletion', () => {
	it('allows deleting an unlocked event with no active gates', () =>
		expect(eventDeleteError(event(1), false)).toBeNull());
	it('requires unlocking first', () =>
		expect(eventDeleteError({ ...event(1), is_locked: true }, false)).toBeTruthy());
	it('requires gates to be released first', () =>
		expect(eventDeleteError(event(1), true)).toBeTruthy());
});

it('only offers submission after every stage closes and all event gates release', () => {
	expect(eventReadyToSubmit([], false)).toBe(false);
	expect(eventReadyToSubmit([true, false], false)).toBe(false);
	expect(eventReadyToSubmit([true], true)).toBe(false);
	expect(eventReadyToSubmit([true], false)).toBe(true);
});
