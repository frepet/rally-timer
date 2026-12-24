import type { Sql } from '$lib/server/db';

// Relay races: teams share one lap count while drivers carry their own tags.
// Team membership references event_participants, so deactivating a driver for
// the event also removes them from their team.
export async function runMigration(sql: Sql) {
	await sql`ALTER TABLE events DROP CONSTRAINT IF EXISTS events_type_check`;
	await sql`
		ALTER TABLE events ADD CONSTRAINT events_type_check
		CHECK (type IN ('rally', 'rallycross', 'training', 'relay'))
	`;
	await sql`
		CREATE TABLE IF NOT EXISTS relay (
			event_id      INTEGER PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
			gate_id       TEXT    REFERENCES gates(id) ON DELETE SET NULL,
			cooldown_ms   INTEGER NOT NULL DEFAULT 10000  CHECK (cooldown_ms >= 0),
			required_laps INTEGER NOT NULL DEFAULT 500    CHECK (required_laps > 0),
			min_change_ms INTEGER NOT NULL DEFAULT 180000 CHECK (min_change_ms >= 0),
			started_at    BIGINT,
			closed_at     BIGINT,
			CHECK (closed_at IS NULL OR started_at IS NOT NULL)
		)
	`;
	await sql`
		CREATE TABLE IF NOT EXISTS relay_teams (
			id         SERIAL  PRIMARY KEY,
			event_id   INTEGER NOT NULL REFERENCES relay(event_id) ON DELETE CASCADE,
			name       TEXT    NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
			color      TEXT    NOT NULL,
			created_at BIGINT  NOT NULL,
			UNIQUE (id, event_id)
		)
	`;
	await sql`
		CREATE TABLE IF NOT EXISTS relay_team_members (
			event_id  INTEGER NOT NULL,
			team_id   INTEGER NOT NULL,
			driver_id INTEGER NOT NULL,
			PRIMARY KEY (event_id, driver_id),
			FOREIGN KEY (team_id, event_id) REFERENCES relay_teams(id, event_id) ON DELETE CASCADE,
			FOREIGN KEY (event_id, driver_id)
				REFERENCES event_participants(event_id, driver_id) ON DELETE CASCADE
		)
	`;
	await sql`CREATE INDEX IF NOT EXISTS relay_teams_event_idx ON relay_teams(event_id)`;
	await sql`CREATE INDEX IF NOT EXISTS relay_team_members_team_idx ON relay_team_members(team_id)`;
}
