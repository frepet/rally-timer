/** Row shapes the rally result pages render. */

export type StageStatus = 'upcoming' | 'live' | 'closed';

export type DisplayStageRow = {
	driver_uuid: string;
	driver_name: string;
	class_name: string;
	stage_ms: number;
	penalty_ms: number;
	delta_p1: number | null;
	delta_prev: number | null;
	position: number;
	dnf: boolean;
	synthetic: boolean;
};

export type StageData = {
	id?: number;
	name: string;
	status: StageStatus;
	rows: DisplayStageRow[];
};

export type DisplayRallyRow = {
	driver_uuid: string;
	driver_name: string;
	class_name: string;
	total_ms: number;
	penalty_ms: number;
	finished_stages: number;
	delta_p1: number | null;
	delta_prev: number | null;
	position: number;
	dnf: boolean;
	dnf_count: number;
	/** First driver of a finished-stages group (gaps within a group are measured from it). */
	group_leader: boolean;
};
