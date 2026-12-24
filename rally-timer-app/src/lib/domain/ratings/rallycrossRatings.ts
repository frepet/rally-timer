import { K_FACTOR, RatingBook } from './elo';

export type RallycrossHeatRanking = {
	heat_number: number;
	/** Driver uuids in finishing order, best first (DNFs ranked after finishers). */
	ranked: string[];
};

export type RallycrossRatings = {
	finalRatings: Map<string, number>;
	/** Rounded rating change per heat number and driver uuid. */
	heatDeltas: Map<number, Map<string, number>>;
};

/**
 * Rallycross: within each heat everyone is paired against everyone (all classes
 * together, like the heat points) and the better finishing position wins the
 * pair with a full K. Ratings update heat by heat, in heat order.
 */
export function computeRallycrossRatings(
	heats: RallycrossHeatRanking[],
	initialRatings?: Map<string, number>
): RallycrossRatings {
	const book = new RatingBook(initialRatings);
	for (const driver of heats.flatMap((heat) => heat.ranked)) book.enter(driver);

	const heatDeltas = new Map<number, Map<string, number>>();
	for (const { heat_number, ranked } of [...heats].sort((a, b) => a.heat_number - b.heat_number)) {
		if (ranked.length < 2) continue;
		ranked.forEach((winner, i) => {
			for (const loser of ranked.slice(i + 1)) book.recordWin(winner, loser, K_FACTOR);
		});
		heatDeltas.set(heat_number, book.closeRound(ranked));
	}
	return { finalRatings: book.finalRatings(), heatDeltas };
}
