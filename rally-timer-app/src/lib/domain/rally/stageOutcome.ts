export type StageFinish = {
	timestamp: number;
	penalty_ms: number;
	/** Placeholder finish of a driver who never crossed the line. */
	dnf: boolean;
	/** Finish time estimated by the "fix DNF" tool. */
	synthetic: boolean;
};

export type StageOutcome = { elapsed_ms: number; dnf: boolean; synthetic: boolean };

/** When a finish counts: penalties push it back. */
const effectiveTimestamp = (finish: StageFinish): number => finish.timestamp + finish.penalty_ms;

/**
 * One driver's result on one stage: the latest start (a restart replaces earlier
 * ones) to the earliest finish at or after it. It is a DNF only when every valid
 * finish is a DNF placeholder. Null while the driver has no valid finish.
 */
export function resolveStageOutcome(
	starts: number[],
	finishes: StageFinish[]
): StageOutcome | null {
	if (starts.length === 0) return null;
	const latestStart = Math.max(...starts);
	const valid = finishes.filter((finish) => effectiveTimestamp(finish) >= latestStart);
	if (valid.length === 0) return null;

	const winning = valid.reduce((best, finish) =>
		effectiveTimestamp(finish) < effectiveTimestamp(best) ? finish : best
	);
	const dnf = valid.every((finish) => finish.dnf);
	return {
		elapsed_ms: effectiveTimestamp(winning) - latestStart,
		dnf,
		synthetic: !dnf && winning.synthetic
	};
}
