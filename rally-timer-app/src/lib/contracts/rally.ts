/** `GET /api/bundle`: everything the rally result pages are computed from. */
export type RallyBundle = {
	drivers: {
		id: number;
		uuid: string;
		name: string;
		rfid_tag: string;
		class_id: number;
		class_name: string;
		active: boolean;
	}[];
	stages: { id: number; name: string; is_closed: boolean }[];
	start_events: { id: number; stage_id: number; driver_id: number; ts: number }[];
	finish_events: {
		id: number;
		stage_id: number;
		ts: number;
		tag: string;
		dnf: boolean;
		penalty_ms: number;
		synthetic: boolean;
	}[];
};

/** `GET /api/stage` */
export type StageSummary = { id: number; name: string; is_closed: boolean; event_count: number };

/** `GET /api/stage/[id]/finishers` */
export type StageFinisher = {
	finish_event_id: number;
	timestamp: number;
	penalty_ms: number;
	driver_id: number;
	driver_name: string;
};

/** `GET /api/stage/[id]/events` */
export type StageTimingEvent = {
	kind: 'start' | 'finish';
	id: number;
	timestamp: number;
	/** Set for starts; a finish is only known by its tag. */
	driver_name: string | null;
	tag: string;
	rssi: number | null;
	/** Signal strength compared with the stage's average finish. */
	rssi_delta: number | null;
};

export type UpcomingStarter = {
	driver_id: number;
	name: string;
	class_id: number;
	class_name: string;
};
export type ScheduledStart = UpcomingStarter & { ts_ms: number };

/** `GET /api/stage/[id]/schedule` */
export type StageSchedule = {
	/** Lets clients correct their own clock. */
	server_now_ms: number;
	/** Every start so far, past and upcoming, in time order. */
	scheduled: ScheduledStart[];
	/** Drivers without a start time yet, in start order. */
	remaining: UpcomingStarter[];
};

/** Sent on `GET /api/stage/[id]/flow/stream` when starts are scheduled or cancelled. */
export type StageFlowMessage = { stage_id: number; action: 'start' | 'stop' };

/** `POST /api/stage/[id]/close` */
export type StageCloseResponse = { dnfCount: number; gateMovedToStageId: number | null };

/** `POST /api/add-missing-dnfs` */
export type MissingDnfsResponse = { startsAdded: number; dnfsAdded: number };
