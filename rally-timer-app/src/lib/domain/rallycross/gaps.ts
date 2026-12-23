import type { RxStandingDisplay } from './display';

/** What decides who a driver can be compared with in a heat. */
export type HeatProgress = { finished: boolean; lap_count: number; ms: number | null };

/**
 * Gap to the driver ahead for each row of a sorted heat. Times only compare
 * between drivers with the same number of laps who both finished or both did
 * not; anyone else gets 0. A null row (laps unknown) gets null and is skipped.
 */
export function gapsToDriverAhead(rows: (HeatProgress | null)[]): (number | null)[] {
	let ahead: HeatProgress | null = null;
	return rows.map((row) => {
		if (row === null) return null;
		const comparable =
			ahead !== null && ahead.finished === row.finished && ahead.lap_count === row.lap_count;
		const gap = comparable && ahead?.ms != null && row.ms !== null ? row.ms - ahead.ms : 0;
		ahead = row;
		return gap;
	});
}

type StandingWithoutGaps = Omit<RxStandingDisplay, 'best_total_laps_down' | 'best_total_delta_ms'>;

/** Best totals compare like heat results: laps down first, then time on the same lap count. */
export function addBestTotalGaps(standings: StandingWithoutGaps[]): RxStandingDisplay[] {
	const timed = standings.filter((s) => s.best_total_ms !== null);
	const laps = (s: StandingWithoutGaps): number => s.best_total_laps ?? 0;
	const mostLaps = Math.max(0, ...timed.map(laps));
	const fastestOn = (lapCount: number): number =>
		Math.min(...timed.filter((s) => laps(s) === lapCount).map((s) => s.best_total_ms!));
	return standings.map((s) =>
		s.best_total_ms === null
			? { ...s, best_total_laps_down: null, best_total_delta_ms: null }
			: {
					...s,
					best_total_laps_down: mostLaps - laps(s),
					best_total_delta_ms: s.best_total_ms - fastestOn(laps(s))
				}
	);
}
