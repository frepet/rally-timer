import type { Sql } from '$lib/server/db';

import { runMigration as run000 } from './000_initial_schema';
import { runMigration as run001 } from './001_class_crud';
import { runMigration as run002 } from './002_class_start_priority';
import { runMigration as run003 } from './003_pages';
import { runMigration as run004 } from './004_drop_leaderboard_views';
import { runMigration as run005 } from './005_stage_is_closed';
import { runMigration as run006 } from './006_finish_events_penalty';
import { runMigration as run007 } from './007_rallycross';
import { runMigration as run008 } from './008_rallycross_heats';
import { runMigration as run009 } from './009_rallycross_manual_position';
import { runMigration as run010 } from './010_rx_best_lap_in_submission';
import { runMigration as run011 } from './011_gate_events_unique_timestamp';
import { runMigration as run012 } from './012_training';
import { runMigration as run013 } from './013_settings';
import { runMigration as run014 } from './014_driver_rating';
import { runMigration as run015 } from './015_stage_order';
import { runMigration as run016 } from './016_drop_stage_time_views';
import { runMigration as run017 } from './017_gate_token';
import { runMigration as run018 } from './018_finish_events_dnf_unique';
import { runMigration as run019 } from './019_gate_enrollment';
import { runMigration as run020 } from './020_drop_gate_token';
import { runMigration as run021 } from './021_start_events_stage_ts_index';
import { runMigration as run022 } from './022_championship_default';
import { runMigration as run023 } from './023_synthetic_finish';
import { runMigration as run024 } from './024_events';
import { runMigration as run025 } from './025_training_submissions';
import { runMigration as run026 } from './026_rx_heat_position';
import { runMigration as run027 } from './027_rx_lap_times';
import { runMigration as run028 } from './028_relay';
import { runMigration as run029 } from './029_site_theme';

export type Migration = [name: string, run: (tx: Sql) => Promise<void>];

/** Every migration, in the order they are applied. Add new ones at the end. */
export const MIGRATIONS: Migration[] = [
	['000_initial_schema', run000],
	['001_class_crud', run001],
	['002_class_start_priority', run002],
	['003_pages', run003],
	['004_drop_leaderboard_views', run004],
	['005_stage_is_closed', run005],
	['006_finish_events_penalty', run006],
	['007_rallycross', run007],
	['008_rallycross_heats', run008],
	['009_rallycross_manual_position', run009],
	['010_rx_best_lap_in_submission', run010],
	['011_gate_events_unique_timestamp', run011],
	['012_training', run012],
	['013_settings', run013],
	['014_driver_rating', run014],
	['015_stage_order', run015],
	['016_drop_stage_time_views', run016],
	['017_gate_token', run017],
	['018_finish_events_dnf_unique', run018],
	['019_gate_enrollment', run019],
	['020_drop_gate_token', run020],
	['021_start_events_stage_ts_index', run021],
	['022_championship_default', run022],
	['023_synthetic_finish', run023],
	['024_events', run024],
	['025_training_submissions', run025],
	['026_rx_heat_position', run026],
	['027_rx_lap_times', run027],
	['028_relay', run028],
	['029_site_theme', run029]
];
