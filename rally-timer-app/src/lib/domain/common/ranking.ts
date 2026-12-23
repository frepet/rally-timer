export type RankedEntry = {
	position: number;
	delta_p1: number;
	delta_prev: number | null;
};

/**
 * Annotate a list of times with position and deltas.
 *
 * @param times Times in milliseconds, **already sorted ascending** — positions
 * are assigned by array index, no sorting is performed here.
 */
export function rankTimes(times: number[]): RankedEntry[] {
	if (times.length === 0) return [];
	const p1 = times[0];
	let prev: number | null = null;
	return times.map((t, i) => {
		const entry: RankedEntry = {
			position: i + 1,
			delta_p1: t - p1,
			delta_prev: prev !== null ? t - prev : null
		};
		prev = t;
		return entry;
	});
}

type RankableRow = { position: number; delta_p1: number | null; delta_prev: number | null };

/** Writes position and deltas onto rows that are already sorted by `getTime`, ascending. */
export function assignPositionsAndDeltas<T extends RankableRow>(
	rows: T[],
	getTime: (row: T) => number
): void {
	rankTimes(rows.map(getTime)).forEach((entry, i) => Object.assign(rows[i], entry));
}
