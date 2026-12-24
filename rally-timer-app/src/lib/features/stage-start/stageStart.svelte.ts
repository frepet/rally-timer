import { api } from '$lib/api/apiClient';
import { startPolling } from '$lib/api/polling';
import { serialized } from '$lib/api/serialized';
import { onStageFlow } from '$lib/api/serverEvents';
import type { Gate } from '$lib/contracts/gates';
import type { StageSchedule } from '$lib/contracts/rally';
import { startSequenceAt } from '$lib/domain/rally/startSequence';
import { fetchGates } from '$lib/features/gates/gateActions';
import { t } from '$lib/stores/locale.svelte';

import { StartAnnouncer } from './startAnnouncer.svelte';

/** Often enough for the countdown and the lights to look immediate. */
const TICK_MS = 100;

const startTimes = (schedule: StageSchedule | null): string =>
	schedule?.scheduled.map(({ driver_id, ts_ms }) => `${driver_id}:${ts_ms}`).join() ?? '';

/**
 * The start sequence of a stage. The server schedules every start up front, so
 * all units that show the page follow the same schedule on their own, against a
 * clock corrected to the server's.
 */
export class StageStart {
	/** Null until loaded. */
	schedule = $state.raw<StageSchedule | null>(null);
	nowMs = $state(Date.now());
	readonly announcer = new StartAnnouncer();
	readonly sequence = $derived(
		startSequenceAt(this.schedule?.scheduled ?? [], this.schedule?.remaining ?? [], this.nowMs)
	);
	#gates = $state.raw<Gate[]>([]);
	/** The gates that time this stage. */
	readonly gateIds = $derived.by(() =>
		this.#gates.filter((gate) => gate.stage_id === this.stageId).map((gate) => gate.id)
	);
	/** Server time minus this device's. */
	#clockOffsetMs = 0;
	/** Whether to follow the server's clock anew: every answer takes a while, so not each time. */
	#clockIsStale = true;

	constructor(readonly stageId: number) {}

	/** Follows the stage until the returned function is called. */
	connect(): () => void {
		const cleanups = [
			onStageFlow(this.stageId, {
				onopen: () => {
					this.#clockIsStale = true;
					this.#reload();
				},
				onmessage: ({ action }) => {
					this.announcer.say(action === 'start' ? t.speechStageStarted : t.speechStageStopped);
					this.#reload();
				}
			}),
			// Also polled, in case the stream is down.
			startPolling(this.#loadSchedule),
			startPolling(async () => (this.#gates = await fetchGates()))
		];
		const ticker = setInterval(this.#tick, TICK_MS);
		return () => {
			clearInterval(ticker);
			cleanups.forEach((cleanup) => cleanup());
		};
	}

	readonly #loadSchedule = serialized(async () => {
		const schedule = await api.get<StageSchedule>(`/api/stage/${this.stageId}/schedule`);
		const startsChanged = startTimes(schedule) !== startTimes(this.schedule);
		this.schedule = schedule;
		if (!startsChanged && !this.#clockIsStale) return;
		this.#clockIsStale = false;
		this.#clockOffsetMs = schedule.server_now_ms - Date.now();
		this.announcer.rearm();
		this.#tick();
	});

	readonly #reload = (): void => {
		this.#loadSchedule().catch((e) => console.warn('Could not load the start schedule', e));
	};

	readonly #tick = (): void => {
		this.nowMs = Date.now() + this.#clockOffsetMs;
		this.announcer.update(this.sequence, this.nowMs);
	};

	/** Schedules the next class. The stage's stream then tells every unit, this one included. */
	async start(gapSeconds: number, wholeClass: boolean): Promise<void> {
		await api.post(`/api/stage/${this.stageId}/start`, {
			gap_seconds: gapSeconds,
			whole_class: wholeClass
		});
	}

	/** Cancels the starts still to come. */
	async stop(): Promise<void> {
		this.announcer.silence();
		try {
			await api.post(`/api/stage/${this.stageId}/stop`);
		} catch (e) {
			// The starts still happen, so they need their beeps back.
			this.announcer.rearm();
			throw e;
		}
	}
}
