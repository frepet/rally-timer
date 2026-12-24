import { beforeEach, expect, it, vi } from 'vitest';

import { speak } from '$lib/audio/speech';
import type { HeatResult } from '$lib/domain/rallycross/heat';

import { FinishAnnouncer } from './finishAnnouncer.svelte';

vi.mock('$lib/audio/speech', () => ({ speak: vi.fn(), primeSpeech: vi.fn() }));

const result = (driver_id: number, finished: boolean): HeatResult =>
	({ driver_id, driver_name: `D${driver_id}`, finished, dnf: false }) as HeatResult;
const spoken = (): string[] => vi.mocked(speak).mock.calls.map(([text]) => text.split(',')[0]);

beforeEach(() => vi.mocked(speak).mockClear());

it('is silent until enabled', () => {
	new FinishAnnouncer().announce({ id: 1, closed: false, results: [result(1, true)] });
	expect(spoken()).toEqual([]);
});

it('announces every finisher once', () => {
	const announcer = new FinishAnnouncer();
	announcer.enable();
	announcer.announce({ id: 1, closed: false, results: [result(1, true), result(2, false)] });
	announcer.announce({ id: 1, closed: false, results: [result(1, true), result(2, true)] });
	expect(spoken()).toEqual(['D1', 'D2']);
});

it('skips those who finished before it was enabled', () => {
	const announcer = new FinishAnnouncer();
	announcer.enable({ id: 1, results: [result(1, true), result(2, false)] });
	announcer.announce({ id: 1, closed: false, results: [result(1, true), result(2, true)] });
	expect(spoken()).toEqual(['D2']);
});

it('starts over for a new heat', () => {
	const announcer = new FinishAnnouncer();
	announcer.enable({ id: 1, results: [result(1, true)] });
	announcer.announce({ id: 2, closed: false, results: [result(1, true)] });
	expect(spoken()).toEqual(['D1']);
});

it('announces the finisher whose pass closed the heat, but no heat that it did not follow', () => {
	const announcer = new FinishAnnouncer();
	announcer.enable();
	announcer.announce({ id: 1, closed: true, results: [result(1, true)] });
	expect(spoken()).toEqual([]);
	announcer.announce({ id: 2, closed: false, results: [result(1, true), result(2, false)] });
	announcer.announce({ id: 2, closed: true, results: [result(1, true), result(2, true)] });
	expect(spoken()).toEqual(['D1', 'D2']);
});
