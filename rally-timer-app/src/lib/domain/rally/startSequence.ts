import { SECOND_MS } from '$lib/domain/common/duration';

type Starter = { driver_id: number; name: string; class_id: number; class_name: string };
type TimedStarter = Starter & { ts_ms: number };

export type StartSequence<S extends TimedStarter, R extends Starter> = {
	/** Starts still to come, soonest first. */
	upcoming: S[];
	/** Everyone who starts at the next start time. */
	nextGroup: S[];
	lastStarted: S | null;
	/** The class that waits for someone to press Start, once the previous one has left. */
	waitingClass: R[];
	/** Nobody is left to start. */
	noMoreDrivers: boolean;
};

/**
 * Where a stage's start sequence is at a moment in time.
 *
 * `scheduled` are the drivers with a start time, in time order, and `remaining`
 * those without one, in start order. Classes are released one at a time. If the
 * sequence was stopped halfway through a class, `remaining` begins with the rest
 * of that same class, which then does not count as a waiting class.
 */
export function startSequenceAt<S extends TimedStarter, R extends Starter>(
	scheduled: S[],
	remaining: R[],
	nowMs: number
): StartSequence<S, R> {
	const upcoming = scheduled.filter((start) => start.ts_ms > nowMs);
	const lastStarted = scheduled.findLast((start) => start.ts_ms <= nowMs) ?? null;
	const nextClassId = remaining.at(0)?.class_id;
	const classIsWaiting =
		upcoming.length === 0 && lastStarted !== null && nextClassId !== lastStarted.class_id;
	return {
		upcoming,
		nextGroup: upcoming.filter((start) => start.ts_ms === upcoming[0].ts_ms),
		lastStarted,
		waitingClass: classIsWaiting
			? remaining.filter((driver) => driver.class_id === nextClassId)
			: [],
		noMoreDrivers: upcoming.length === 0 && remaining.length === 0
	};
}

/** How long the start lights stay green after a start. */
const GO_LIGHT_MS = 1500;

export const START_LIGHTS = 5;
export type StartLights = { color: 'off' | 'amber' | 'green'; lit: number };

/** The row of start lights: one more lit for every second closer to the start, then all green. */
export function startLightsAt(
	{ upcoming, lastStarted }: StartSequence<TimedStarter, Starter>,
	nowMs: number
): StartLights {
	if (lastStarted && nowMs - lastStarted.ts_ms < GO_LIGHT_MS)
		return { color: 'green', lit: START_LIGHTS };
	const secondsLeft = upcoming.length
		? Math.ceil((upcoming[0].ts_ms - nowMs) / SECOND_MS)
		: Infinity;
	if (secondsLeft > START_LIGHTS) return { color: 'off', lit: 0 };
	return { color: 'amber', lit: secondsLeft };
}

export type StartListEntry = Omit<Starter, 'class_id'> & { position: number };

/** Drivers who have not started yet, with their place in the whole start order. */
export function driversToStart(
	scheduled: TimedStarter[],
	remaining: Starter[],
	nowMs: number
): StartListEntry[] {
	return [...scheduled, ...remaining]
		.map((driver, i) => ({ ...driver, position: i + 1 }))
		.filter((driver) => !('ts_ms' in driver) || Number(driver.ts_ms) > nowMs)
		.map(({ driver_id, name, class_name, position }) => ({
			driver_id,
			name,
			class_name,
			position
		}));
}
