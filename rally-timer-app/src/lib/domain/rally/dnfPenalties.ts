import { MINUTE_MS, SECOND_MS } from '$lib/domain/common/duration';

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

/**
 * The placeholder finish of every starter without a real one: their latest
 * start plus the class's DNF time. `starts` may hold several per driver.
 */
export function dnfPlaceholders(starts: StageStarter[], finishes: RealFinish[]): DnfPlaceholder[] {
	const latestStarts = [...Map.groupBy(starts, (start) => start.driver_id).values()].map((own) =>
		own.reduce((latest, start) => (start.ts_ms > latest.ts_ms ? start : latest))
	);

	const slowestByClass = new Map<number, number>();
	const unfinished: StageStarter[] = [];
	for (const start of latestStarts) {
		const finishTimes = finishes
			.filter((finish) => finish.tag === start.tag && finish.timestamp >= start.ts_ms)
			.map((finish) => finish.timestamp);
		if (finishTimes.length === 0) {
			unfinished.push(start);
			continue;
		}
		const elapsedMs = Math.min(...finishTimes) - start.ts_ms;
		slowestByClass.set(
			start.class_id,
			Math.max(elapsedMs, slowestByClass.get(start.class_id) ?? elapsedMs)
		);
	}

	return unfinished.map(({ driver_id, class_id, tag, ts_ms }) => ({
		driver_id,
		tag,
		timestamp: ts_ms + dnfPenaltyMs(slowestByClass.get(class_id))
	}));
}
