/** Rating of a driver who has never been rated. The database column defaults to the same value. */
export const BASE_RATING = 1500;
/** Most points one pairing can move. */
export const K_FACTOR = 32;
/** Rating lead at which the favourite is expected to win ten times as often. */
const RATING_SCALE = 400;

/** Probability (0–1) that a driver rated `own` beats one rated `opponent`. */
export function expectedScore(own: number, opponent: number): number {
	return 1 / (1 + Math.pow(10, (opponent - own) / RATING_SCALE));
}

/**
 * Ratings that move round by round (a stage or a heat). Every pairing within a
 * round is judged on the ratings from before it; `closeRound` applies them all.
 */
export class RatingBook {
	#ratings = new Map<string, number>();
	#roundDeltas = new Map<string, number>();
	#initial: ReadonlyMap<string, number>;

	constructor(initial: ReadonlyMap<string, number> = new Map()) {
		this.#initial = initial;
	}

	/** Makes a driver part of the result even if no pairing ever moves their rating. */
	enter(driver: string): void {
		if (!this.#ratings.has(driver)) {
			this.#ratings.set(driver, this.#initial.get(driver) ?? BASE_RATING);
		}
	}

	#rating(driver: string): number {
		this.enter(driver);
		return this.#ratings.get(driver)!;
	}

	/** Records that `winner` beat `loser`, moving at most `k` points between them. */
	recordWin(winner: string, loser: string, k: number): void {
		const change = k * (1 - expectedScore(this.#rating(winner), this.#rating(loser)));
		this.#roundDeltas.set(winner, (this.#roundDeltas.get(winner) ?? 0) + change);
		this.#roundDeltas.set(loser, (this.#roundDeltas.get(loser) ?? 0) - change);
	}

	/** Applies the round's changes and returns them, rounded, for every listed driver. */
	closeRound(drivers: string[]): Map<string, number> {
		for (const [driver, delta] of this.#roundDeltas) {
			this.#ratings.set(driver, this.#rating(driver) + delta);
		}
		const rounded = new Map(
			drivers.map((driver) => [driver, Math.round(this.#roundDeltas.get(driver) ?? 0)])
		);
		this.#roundDeltas.clear();
		return rounded;
	}

	finalRatings(): Map<string, number> {
		return new Map([...this.#ratings].map(([driver, rating]) => [driver, Math.round(rating)]));
	}
}
