import { json, error, type RequestEvent } from '@sveltejs/kit';
import { sql } from '../../../../../lib/server/db';
import { uuidParam } from '../../../../../lib/server/schemas';
import { positionToPoints } from '../../../../../lib/domain/scoring';
import { calculateStandings } from '../../../../../lib/domain/standings';
import {
	rankChampionshipResults,
	type ChampionshipResultRow
} from '../../../../../lib/domain/championshipRanking';

export async function GET(event: RequestEvent): Promise<Response> {
	const parsed = uuidParam.safeParse(event.params.id);
	if (!parsed.success) throw error(400, 'Invalid championship id');
	const id = parsed.data;
	const [champ] = await sql`SELECT id FROM championships WHERE id = ${id}::uuid`;
	if (!champ) throw error(404, 'Championship not found');

	const rows = await sql`
		SELECT
			rr.rally_id,
			sr.name   AS rally_name,
			sr.event_type,
			rr.stage_name,
			rr.driver_uuid,
			rr.driver_name,
			rr.class_id,
			rr.class_name,
			rr.elapsed_ms,
			rr.best_lap_ms,
			rr.dnf,
			rr.heat_position
		FROM rally_results rr
		JOIN championship_rallies cr ON cr.rally_id = rr.rally_id
		JOIN submitted_rallies sr    ON sr.id = rr.rally_id
		WHERE cr.championship_id = ${id}::uuid
	`;

	const stageRows: ChampionshipResultRow[] = rows.map((r) => ({
		rally_id: r.rally_id as string,
		rally_name: r.rally_name as string,
		event_type: r.event_type as ChampionshipResultRow['event_type'],
		stage_name: r.stage_name as string,
		driver_uuid: r.driver_uuid as string,
		driver_name: r.driver_name as string,
		class_id: Number(r.class_id),
		class_name: r.class_name as string,
		elapsed_ms: r.elapsed_ms === null ? null : Number(r.elapsed_ms),
		best_lap_ms: r.best_lap_ms === null ? null : Number(r.best_lap_ms),
		dnf: Boolean(r.dnf),
		heat_position: r.heat_position === null ? null : Number(r.heat_position)
	}));

	const standings = calculateStandings(
		rankChampionshipResults(stageRows).map((r) => ({
			rally_id: r.rally_id,
			rally_name: r.rally_name,
			driver_uuid: r.driver_uuid,
			driver_name: r.driver_name,
			class_id: r.class_id,
			class_name: r.class_name,
			position: r.position,
			total_ms: r.is_dnf ? null : r.total_ms
		})),
		positionToPoints
	);

	return json(standings);
}
