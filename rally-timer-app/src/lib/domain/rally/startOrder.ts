import { compareRallyProgress, type RallyProgress } from './rallyResults';

export type StartOrderDriver = {
	id: number;
	name: string;
	rfid_tag: string;
	class_id: number;
	class_name: string;
	class_start_priority: number;
	/** Null before their first completed stage. */
	progress: RallyProgress | null;
	rating: number;
};

export type StartOrderEntry = {
	id: number;
	name: string;
	rfid_tag: string;
	class_id: number;
	class_name: string;
};

export function computeStartOrder(drivers: StartOrderDriver[]): StartOrderEntry[] {
	const sorted = [...drivers].sort((a, b) => {
		if (a.class_start_priority !== b.class_start_priority) {
			return b.class_start_priority - a.class_start_priority;
		}
		if (a.class_name !== b.class_name) {
			return a.class_name.localeCompare(b.class_name);
		}
		// Leader first, as in the results; drivers without a time start last.
		if (a.progress && b.progress) {
			const byProgress = compareRallyProgress(a.progress, b.progress);
			if (byProgress !== 0) return byProgress;
		} else if (a.progress || b.progress) {
			return a.progress ? -1 : 1;
		}
		// No times to separate them (typically the first stage): the highest
		// rated driver starts first.
		if (a.rating !== b.rating) return b.rating - a.rating;
		return a.name.localeCompare(b.name);
	});

	return sorted.map((d) => ({
		id: d.id,
		name: d.name,
		rfid_tag: d.rfid_tag,
		class_id: d.class_id,
		class_name: d.class_name
	}));
}

/**
 * Take only the leading run of `order` that belongs to the next class due to
 * start (the class of the first entry). `order` must already be sorted by
 * `computeStartOrder`, so that class's drivers are contiguous at the front.
 */
export function nextClassBatch(order: StartOrderEntry[]): StartOrderEntry[] {
	if (order.length === 0) return [];
	const classId = order[0].class_id;
	const end = order.findIndex((d) => d.class_id !== classId);
	return end === -1 ? order : order.slice(0, end);
}
