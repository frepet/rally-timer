import { MINUTE_MS, SECOND_MS } from '$lib/domain/common/duration';

import { resolveStageOutcome, type StageFinish } from './stageOutcome';

/** Added to the slowest time in the class to get a DNF driver's stage time. */
export const DNF_PENALTY_MS = 30 * SECOND_MS;
/** DNF stage time when nobody in the class finished. */
export const DNF_FALLBACK_MS = 10 * MINUTE_MS;

export function dnfPenaltyMs(slowestInClassMs: number | undefined): number {
	return slowestInClassMs !== undefined ? slowestInClassMs + DNF_PENALTY_MS : DNF_FALLBACK_MS;
}

export type StageStarter = { driver_id: number; class_id: number; tag: string; ts_ms: number };
export type RealFinish = { tag: string; timestamp: number };
export type DnfPlaceholder = { driver_id: number; tag: string; timestamp: number };

/** Without a penalty: that belongs to one driver and says nothing about the class. */
const asDriven = ({ timestamp }: RealFinish): StageFinish => ({
	timestamp,
	penalty_ms: 0,
	dnf: false,
	synthetic: false
});

/**
 * The placeholder finish of every starter without a real one: their latest
 * start plus the class's DNF time. `starts` may hold several per driver.
 */
export function dnfPlaceholders(starts: StageStarter[], finishes: RealFinish[]): DnfPlaceholder[] {
	const slowestByClass = new Map<number, number>();
	const unfinished: StageStarter[] = [];
	for (const own of Map.groupBy(starts, (start) => start.driver_id).values()) {
		const latest = own.reduce((a, b) => (b.ts_ms > a.ts_ms ? b : a));
		const outcome = resolveStageOutcome(
			own.map((start) => start.ts_ms),
			finishes.filter((finish) => finish.tag === latest.tag).map(asDriven)
		);
		if (outcome === null) {
			unfinished.push(latest);
			continue;
		}
		slowestByClass.set(
			latest.class_id,
			Math.max(outcome.elapsed_ms, slowestByClass.get(latest.class_id) ?? 0)
		);
	}

	return unfinished.map(({ driver_id, class_id, tag, ts_ms }) => ({
		driver_id,
		tag,
		timestamp: ts_ms + dnfPenaltyMs(slowestByClass.get(class_id))
	}));
}
