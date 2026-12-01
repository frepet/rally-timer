import { json, error, type RequestEvent } from '@sveltejs/kit';
import { sql } from '../../../../lib/server/db';
import { z } from 'zod';
import { throwIfNotAdmin } from '../../../../lib/server/keycloak';

const renameSchema = z.object({ name: z.string().trim().min(1).max(200) });

export async function GET(event: RequestEvent): Promise<Response> {
	const id = event.params.id!;
	const [rally] =
		await sql`SELECT id, name, submitted_at, event_type FROM submitted_rallies WHERE id = ${id}::uuid`;
	if (!rally) throw error(404, 'Submitted rally not found');

	const [championships, results, driverRatings, trainingResults] = await Promise.all([
		sql`
			SELECT c.id, c.name
			FROM championship_rallies cr
			JOIN championships c ON c.id = cr.championship_id
			WHERE cr.rally_id = ${id}::uuid
			ORDER BY c.name
		`,
		sql`
			SELECT driver_uuid, driver_name, class_id, class_name, stage_name, stage_order, elapsed_ms, best_lap_ms, dnf, synthetic, heat_position, lap_times_ms
			FROM rally_results
			WHERE rally_id = ${id}::uuid
			ORDER BY driver_name, stage_name
		`,
		sql`
			SELECT DISTINCT rdr.driver_uuid::text, rr.driver_name, rdr.rating_before, rdr.rating_after
			FROM rally_driver_ratings rdr
			JOIN rally_results rr
				ON rr.rally_id = rdr.rally_id AND rr.driver_uuid = rdr.driver_uuid
			WHERE rdr.rally_id = ${id}::uuid
		`,
		sql`
			SELECT driver_id, driver_name, class_id, class_name, tag, lap_count,
			       best_lap_ms, median_lap_ms, last_lap_ms, last_pass_ms, laps
			FROM submitted_training_results
			WHERE rally_id = ${id}::uuid
			ORDER BY best_lap_ms NULLS LAST, driver_name
		`
	]);

	return json({
		...rally,
		submitted_at: Number(rally.submitted_at),
		championships,
		results: results.map((r) => ({
			...r,
			elapsed_ms: r.elapsed_ms != null ? Number(r.elapsed_ms) : null,
			best_lap_ms: r.best_lap_ms != null ? Number(r.best_lap_ms) : null
		})),
		driver_ratings: driverRatings.map((r) => ({
			driver_uuid: r.driver_uuid as string,
			driver_name: r.driver_name as string,
			rating_before: r.rating_before as number,
			rating_after: r.rating_after as number
		})),
		training_results: trainingResults.map((r) => ({
			...r,
			lap_count: Number(r.lap_count),
			best_lap_ms: r.best_lap_ms === null ? null : Number(r.best_lap_ms),
			median_lap_ms: r.median_lap_ms === null ? null : Number(r.median_lap_ms),
			last_lap_ms: r.last_lap_ms === null ? null : Number(r.last_lap_ms),
			last_pass_ms: r.last_pass_ms === null ? null : Number(r.last_pass_ms)
		}))
	});
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = event.params.id!;
	const result = await sql`DELETE FROM submitted_rallies WHERE id = ${id}::uuid`;
	if (result.count === 0) throw error(404, 'Submitted rally not found');
	return new Response(null, { status: 204 });
}

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const parsed = renameSchema.safeParse(await event.request.json().catch(() => null));
	if (!parsed.success) throw error(400, 'Invalid name');
	const id = event.params.id!;
	const { name } = parsed.data;
	return sql.begin(async (tx) => {
		const [row] = await tx`
			UPDATE submitted_rallies SET name = ${name} WHERE id = ${id}::uuid
			RETURNING id, name, event_id
		`;
		if (!row) throw error(404, 'Submitted rally not found');
		// Keep the originating event's name in step so the two never disagree.
		if (row.event_id !== null)
			await tx`UPDATE events SET name = ${name} WHERE id = ${row.event_id}`;
		return json({ id: row.id as string, name: row.name as string });
	});
}
