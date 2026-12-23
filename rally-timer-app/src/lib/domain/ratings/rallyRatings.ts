import type { DisplayStageRow, StageData } from '$lib/domain/rally/display';

import { K_FACTOR, RatingBook } from './elo';

// 10% of winning time as the time scale; tanh saturates toward 1 beyond ~3x that.
const MARGIN_SCALE = 0.1;

export type RallyRatings = {
	finalRatings: Map<string, number>;
	/** Rounded rating change per stage name and driver uuid. */
	stageDeltas: Map<string, Map<string, number>>;
};

/** K scaled by the winning margin, so close finishes yield a near-zero change. */
function marginK(winnerMs: number, loserMs: number): number {
	const gapMs = loserMs - winnerMs;
	// Equal times mean no information; non-positive times are corrupt data.
	// Both would otherwise produce NaN/Infinity inside tanh (0/0 or x/0).
	if (gapMs === 0 || winnerMs <= 0) return 0;
	return K_FACTOR * Math.tanh(gapMs / (winnerMs * MARGIN_SCALE));
}

function ratePairs(classRows: DisplayStageRow[], book: RatingBook): void {
	// DNFs carry no rating information.
	const finishers = classRows.filter((row) => !row.dnf);
	finishers.forEach((a, i) => {
		for (const b of finishers.slice(i + 1)) {
			const [winner, loser] = a.stage_ms <= b.stage_ms ? [a, b] : [b, a];
			book.recordWin(
				winner.driver_uuid,
				loser.driver_uuid,
				marginK(winner.stage_ms, loser.stage_ms)
			);
		}
	});
}

/** Rallies: on every stage, each driver is paired with everyone in their class. */
export function computeRallyRatings(
	stages: StageData[],
	initialRatings?: Map<string, number>
): RallyRatings {
	const book = new RatingBook(initialRatings);
	for (const row of stages.flatMap((stage) => stage.rows)) book.enter(row.driver_uuid);

	const stageDeltas = new Map<string, Map<string, number>>();
	for (const stage of stages) {
		if (stage.rows.length < 2) continue;
		for (const classRows of Map.groupBy(stage.rows, (row) => row.class_name).values()) {
			ratePairs(classRows, book);
		}
		stageDeltas.set(stage.name, book.closeRound(stage.rows.map((row) => row.driver_uuid)));
	}
	return { finalRatings: book.finalRatings(), stageDeltas };
}
