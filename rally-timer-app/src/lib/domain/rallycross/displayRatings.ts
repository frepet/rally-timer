import { BASE_RATING } from '$lib/domain/ratings/elo';
import { computeRallycrossRatings } from '$lib/domain/ratings/rallycrossRatings';

import type { RxDisplay } from './display';
import type { OverallResult } from './heat';

/** Ratings from before the event, by driver uuid. Unrated drivers are left out. */
export function ratingsBefore(results: OverallResult[]): Map<string, number> {
	return new Map(
		results.flatMap(({ driver_uuid, rating_before }) =>
			driver_uuid && rating_before != null ? [[driver_uuid, rating_before] as const] : []
		)
	);
}

/**
 * Fills in rating changes: per heat for each entry and over the whole event for each
 * standing. Rating deltas are computed all-vs-all by heat position, the same way as
 * when the event is submitted. Drivers without a uuid are left without rating info.
 */
export function applyRxRatings(display: RxDisplay, initialRatings: Map<string, number>): RxDisplay {
	const { finalRatings, heatDeltas } = computeRallycrossRatings(
		display.heats.map((heat) => ({
			heat_number: heat.number,
			ranked: heat.entries.flatMap((entry) => (entry.driver_uuid ? [entry.driver_uuid] : []))
		})),
		initialRatings
	);
	return {
		heats: display.heats.map((heat) => ({
			...heat,
			entries: heat.entries.map((entry) => ({
				...entry,
				rating_delta: entry.driver_uuid
					? (heatDeltas.get(heat.number)?.get(entry.driver_uuid) ?? null)
					: null
			}))
		})),
		standings: display.standings.map((standing) => {
			const uuid = standing.driver_uuid;
			const rating = uuid ? finalRatings.get(uuid) : undefined;
			if (!uuid || rating === undefined) return { ...standing, rating: null, rating_delta: null };
			return {
				...standing,
				rating,
				rating_delta: rating - (initialRatings.get(uuid) ?? BASE_RATING)
			};
		})
	};
}
