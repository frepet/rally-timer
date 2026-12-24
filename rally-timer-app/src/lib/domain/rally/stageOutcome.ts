export type StageFinish = {
	timestamp: number;
	penalty_ms: number;
	/** Placeholder finish of a driver who never crossed the line. */
	dnf: boolean;
	/** Finish time estimated by the "fix DNF" tool. */
	synthetic: boolean;
};

export type StageOutcome<Finish extends StageFinish = StageFinish> = {
	elapsed_ms: number;
	dnf: boolean;
	synthetic: boolean;
	/** The start it is measured from. */
	start_ms: number;
	/** The finish that decided it. */
	finish: Finish;
};

/** When a finish counts: penalties push it back. */
const effectiveTimestamp = (finish: StageFinish): number => finish.timestamp + finish.penalty_ms;

/**
 * One driver's result on one stage: the latest start (a restart replaces earlier
 * ones) to the earliest finish at or after it. It is a DNF only when every valid
 * finish is a DNF placeholder. Null while the driver has no valid finish.
 */
export function resolveStageOutcome<Finish extends StageFinish>(
	starts: number[],
	finishes: Finish[]
): StageOutcome<Finish> | null {
	if (starts.length === 0) return null;
	const latestStart = Math.max(...starts);
	const valid = finishes.filter((finish) => finish.timestamp >= latestStart);
	if (valid.length === 0) return null;

	// A real finish that arrives late replaces the placeholder.
	const real = valid.filter((finish) => !finish.dnf);
	const dnf = real.length === 0;
	const winning = (dnf ? valid : real).reduce((best, finish) =>
		effectiveTimestamp(finish) < effectiveTimestamp(best) ? finish : best
	);
	return {
		elapsed_ms: effectiveTimestamp(winning) - latestStart,
		dnf,
		synthetic: !dnf && winning.synthetic,
		start_ms: latestStart,
		finish: winning
	};
}
