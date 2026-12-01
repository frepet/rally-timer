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

export type StageStatus = 'upcoming' | 'live' | 'closed';

export type StageData = {
	id?: number;
	name: string;
	status: StageStatus;
	rows: DisplayStageRow[];
};

import { rankTimes } from './domain/ranking';

export function formatMs(ms: number | null | undefined): string {
	if (ms == null) return '—';
	if (ms < 0) return `-${formatMs(-ms)}`;
	const sec = Math.floor(ms / 1000);
	const m = Math.floor(sec / 60);
	const s = sec % 60;
	const cs = Math.floor((ms % 1000) / 10);
	return `${m}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

/** Long durations (race and drive times): h:mm:ss from one hour, otherwise as formatMs. */
export function formatDuration(ms: number | null | undefined): string {
	if (ms == null) return '—';
	if (ms < 0) return `-${formatDuration(-ms)}`;
	if (ms < 3_600_000) return formatMs(ms);
	const sec = Math.floor(ms / 1000);
	const h = Math.floor(sec / 3600);
	const m = Math.floor((sec % 3600) / 60);
	const s = sec % 60;
	return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function assignPositionsAndDeltas<
	T extends { position: number; delta_p1: number | null; delta_prev: number | null }
>(rows: T[], getTime: (r: T) => number): void {
	const ranked = rankTimes(rows.map(getTime));
	ranked.forEach((entry, i) => {
		rows[i].position = entry.position;
		rows[i].delta_p1 = entry.delta_p1;
		rows[i].delta_prev = entry.delta_prev;
	});
}
