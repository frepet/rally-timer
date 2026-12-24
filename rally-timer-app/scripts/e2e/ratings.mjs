/** What a submission does to the ratings of its drivers, in rally and rallycross alike. */
import assert from 'node:assert/strict';

/** Checks that `winner` gained and `loser` lost, and that these are now the drivers' ratings. */
export async function assertRatingsSaved(db, { driver_ratings }, winner, loser) {
	const gain = (name) => {
		const rating = driver_ratings.find((row) => row.driver_name === name);
		return rating.rating_after - rating.rating_before;
	};
	assert.ok(gain(winner) > 0, `${winner} gains rating`);
	assert.ok(gain(loser) < 0, `${loser} loses rating`);

	const uuids = driver_ratings.map((row) => row.driver_uuid);
	const current = await db`
		SELECT uuid::text AS uuid, rating FROM drivers WHERE uuid::text = ANY(${uuids})
	`;
	assert.deepEqual(
		Object.fromEntries(current.map((row) => [row.uuid, Number(row.rating)])),
		Object.fromEntries(driver_ratings.map((row) => [row.driver_uuid, Number(row.rating_after)]))
	);
}
