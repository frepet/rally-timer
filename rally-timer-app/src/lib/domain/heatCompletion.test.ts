import { expect, it } from 'vitest';
import { heatIsComplete } from './heatCompletion';
it('waits for every racing driver to finish required laps', () => {
	const entries = [
		{ tag: 'a', ts_ms: 100, dnf: false },
		{ tag: 'b', ts_ms: 100, dnf: false }
	];
	expect(heatIsComplete(entries, [{ tag: 'a', timestamp: 200 }], 1, 0)).toBe(false);
	expect(
		heatIsComplete(
			entries,
			[
				{ tag: 'a', timestamp: 200 },
				{ tag: 'b', timestamp: 300 }
			],
			1,
			0
		)
	).toBe(true);
});
it('ignores DNF entries and passes before driver start', () => {
	expect(
		heatIsComplete(
			[
				{ tag: 'a', ts_ms: 100, dnf: false },
				{ tag: 'b', ts_ms: 100, dnf: true }
			],
			[{ tag: 'a', timestamp: 90 }],
			1,
			0
		)
	).toBe(false);
	expect(
		heatIsComplete(
			[
				{ tag: 'a', ts_ms: 100, dnf: false },
				{ tag: 'b', ts_ms: 100, dnf: true }
			],
			[{ tag: 'a', timestamp: 200 }],
			1,
			0
		)
	).toBe(true);
});

// Reported bug: after the leader finishes, a driver who is short of the required laps
// but crosses the line again (waves their tag) should count as having finished the heat.
it('closes once every driver has crossed the line after the leader finished', () => {
	const entries = [
		{ tag: 'a', ts_ms: 0, dnf: false },
		{ tag: 'b', ts_ms: 0, dnf: false },
		{ tag: 'c', ts_ms: 0, dnf: false }
	];
	const leaderDone = [
		{ tag: 'a', timestamp: 100 },
		{ tag: 'a', timestamp: 200 },
		{ tag: 'a', timestamp: 300 } // leader completes 3 laps at t=300
	];
	const others = [
		{ tag: 'b', timestamp: 110 },
		{ tag: 'b', timestamp: 330 }, // b is a lap short but crosses the line after the leader
		{ tag: 'c', timestamp: 120 }
	];
	// c has not crossed since the leader finished -> still running
	expect(heatIsComplete(entries, [...leaderDone, ...others], 3, 0)).toBe(false);
	// c waves the tag after the leader finished -> heat should close
	expect(
		heatIsComplete(entries, [...leaderDone, ...others, { tag: 'c', timestamp: 400 }], 3, 0)
	).toBe(true);
});
