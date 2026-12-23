import { beforeEach, describe, expect, it, vi } from 'vitest';

import { speak } from '$lib/audio/speech';
import { scheduleCountdown } from '$lib/audio/startCountdown';
import { startSequenceAt } from '$lib/domain/rally/startSequence';
import { t } from '$lib/stores/locale.svelte';

import { StartAnnouncer } from './startAnnouncer.svelte';

const cancelBeeps = vi.hoisted(() => vi.fn());
vi.mock('$lib/audio/speech', () => ({ speak: vi.fn(), primeSpeech: vi.fn() }));
vi.mock('$lib/audio/beep', () => ({ primeAudio: vi.fn(), closeAudio: vi.fn() }));
vi.mock('$lib/audio/startCountdown', () => ({ scheduleCountdown: vi.fn(() => cancelBeeps) }));

const driver = (driver_id: number, class_name: string) => ({
	driver_id,
	name: `D${driver_id}`,
	class_id: class_name.charCodeAt(0),
	class_name
});
const alice = { ...driver(1, 'A'), ts_ms: 10_000 };
const bob = { ...driver(2, 'A'), ts_ms: 20_000 };

let announcer: StartAnnouncer;
function updateAt(nowMs: number, scheduled = [alice, bob], remaining = [driver(3, 'B')]): void {
	announcer.update(startSequenceAt(scheduled, remaining, nowMs), nowMs);
}
const spoken = (): string[] => vi.mocked(speak).mock.calls.map(([text]) => text);

beforeEach(() => {
	vi.clearAllMocks();
	announcer = new StartAnnouncer();
});

it('is silent until enabled', () => {
	updateAt(0);
	announcer.say('hello');
	expect(speak).not.toHaveBeenCalled();
	expect(scheduleCountdown).not.toHaveBeenCalled();
});

describe('when enabled', () => {
	beforeEach(() => announcer.enable());

	it('calls every driver and beeps down to every start, once', () => {
		updateAt(4_000);
		updateAt(5_000);
		updateAt(10_000);
		expect(spoken()).toEqual([t.speechNextDriver('D1'), t.speechNextDriver('D2')]);
		expect(vi.mocked(scheduleCountdown).mock.calls).toEqual([[6], [10]]);
	});

	it('calls a class that starts together as one', () => {
		updateAt(0, [alice, { ...bob, ts_ms: alice.ts_ms }]);
		expect(spoken()).toEqual([t.speechNextClass('A', 2)]);
	});

	it('schedules the beeps again when the starts have changed, without calling again', () => {
		updateAt(4_000);
		announcer.rearm();
		expect(cancelBeeps).toHaveBeenCalledOnce();
		updateAt(5_000);
		expect(scheduleCountdown).toHaveBeenLastCalledWith(5);
		expect(speak).toHaveBeenCalledOnce();
	});

	it('says once that a class is done and which one is next', () => {
		updateAt(30_000);
		updateAt(31_000);
		expect(spoken()).toEqual([t.speechClassDone('A', 'B')]);
	});

	it('says that there are no more drivers', () => {
		updateAt(15_000, [alice, bob], []);
		updateAt(30_000, [alice, bob], []);
		updateAt(31_000, [alice, bob], []);
		expect(spoken()).toEqual([t.speechNextDriver('D2'), t.speechNoMoreDrivers]);
	});

	it('stays quiet when a class was stopped halfway', () => {
		updateAt(15_000, [alice], [bob]);
		expect(speak).not.toHaveBeenCalled();
	});
});
