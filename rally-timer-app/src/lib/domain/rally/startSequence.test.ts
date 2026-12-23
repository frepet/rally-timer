import { describe, expect, it } from 'vitest';

import { driversToStart, startLightsAt, startSequenceAt } from './startSequence';

const driver = (driver_id: number, class_id: number) => ({
	driver_id,
	name: `D${driver_id}`,
	class_id,
	class_name: `C${class_id}`
});
const start = (driver_id: number, class_id: number, ts_ms: number) => ({
	...driver(driver_id, class_id),
	ts_ms
});
const ids = (list: { driver_id: number }[]): number[] => list.map((d) => d.driver_id);

describe('startSequenceAt', () => {
	it('separates past from upcoming starts', () => {
		const sequence = startSequenceAt([start(1, 1, 1000), start(2, 1, 2000)], [], 1500);
		expect(sequence.lastStarted?.driver_id).toBe(1);
		expect(ids(sequence.upcoming)).toEqual([2]);
	});

	it('groups drivers who start together', () => {
		const scheduled = [start(1, 1, 1000), start(2, 1, 1000), start(3, 1, 2000)];
		expect(ids(startSequenceAt(scheduled, [], 0).nextGroup)).toEqual([1, 2]);
	});

	it('tells which class waits once the previous one has left', () => {
		const remaining = [driver(2, 2), driver(3, 2), driver(4, 3)];
		const scheduled = [start(1, 1, 1000)];
		expect(startSequenceAt(scheduled, remaining, 500).waitingClass).toEqual([]);
		expect(ids(startSequenceAt(scheduled, remaining, 1000).waitingClass)).toEqual([2, 3]);
	});

	it('has no waiting class before the first start or in the middle of a class', () => {
		expect(startSequenceAt([], [driver(1, 1)], 0).waitingClass).toEqual([]);
		const stopped = startSequenceAt([start(1, 1, 1000)], [driver(2, 1), driver(3, 2)], 2000);
		expect(stopped.waitingClass).toEqual([]);
	});

	it('has no waiting class when everyone has started', () => {
		const sequence = startSequenceAt([start(1, 1, 1000)], [], 2000);
		expect(sequence.waitingClass).toEqual([]);
		expect(sequence.noMoreDrivers).toBe(true);
	});
});

describe('startLightsAt', () => {
	const lights = (nowMs: number) =>
		startLightsAt(startSequenceAt([start(1, 1, 10_000), start(2, 1, 20_000)], [], nowMs), nowMs);

	it('are off until five seconds before', () => {
		expect(lights(4_000)).toEqual({ color: 'off', lit: 0 });
	});

	it('show the whole seconds left', () => {
		expect(lights(5_000)).toEqual({ color: 'amber', lit: 5 });
		expect(lights(9_900)).toEqual({ color: 'amber', lit: 1 });
	});

	it('are green right after a start, then off again', () => {
		expect(lights(10_000).color).toBe('green');
		expect(lights(11_600).color).toBe('off');
		expect(lights(30_000).color).toBe('off');
	});
});

it('driversToStart keeps the original place of drivers still to start', () => {
	const left = driversToStart([start(1, 1, 1000), start(2, 1, 2000)], [driver(3, 2)], 1500);
	expect(left).toEqual([
		{ driver_id: 2, name: 'D2', class_name: 'C1', position: 2 },
		{ driver_id: 3, name: 'D3', class_name: 'C2', position: 3 }
	]);
});
