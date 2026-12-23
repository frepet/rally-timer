import { closeAudio, primeAudio } from '$lib/audio/beep';
import { primeSpeech, speak } from '$lib/audio/speech';
import { scheduleCountdown } from '$lib/audio/startCountdown';
import type { ScheduledStart, UpcomingStarter } from '$lib/contracts/rally';
import { SECOND_MS } from '$lib/domain/common/duration';
import type { StartSequence } from '$lib/domain/rally/startSequence';
import { t } from '$lib/stores/locale.svelte';

type Sequence = StartSequence<ScheduledStart, UpcomingStarter>;

/**
 * The sound of a start sequence: beeps down to every start, and speech that
 * tells who is next. Silent until enabled.
 */
export class StartAnnouncer {
	enabled = $state(false);
	/** The start that beeps are scheduled for. */
	#armedFor: number | null = null;
	/** The start whose drivers have been called; null before the first. */
	#calledFor: number | null = null;
	/** Whether the pause after the last scheduled start has been explained. */
	#pauseExplained = false;
	#cancelBeeps: () => void = () => {};

	/** Call it from a user gesture, or the browser stays silent. */
	async enable(): Promise<void> {
		primeSpeech();
		await primeAudio();
		this.enabled = true;
	}

	say(text: string): void {
		if (this.enabled) speak(text);
	}

	silence(): void {
		this.#cancelBeeps();
		this.#cancelBeeps = () => {};
	}

	/** Schedules the beeps again at the next update, as the starts or the clock have changed. */
	rearm(): void {
		this.silence();
		this.#armedFor = null;
	}

	/** Call it often: it only does something when the sequence has moved on. */
	update(sequence: Sequence, nowMs: number): void {
		if (!this.enabled) return;
		const next = sequence.upcoming.at(0);
		if (!next) return this.#explainPause(sequence);
		this.#pauseExplained = false;
		if (this.#armedFor !== next.ts_ms) {
			this.#armedFor = next.ts_ms;
			this.#cancelBeeps = scheduleCountdown((next.ts_ms - nowMs) / SECOND_MS);
		}
		if (this.#calledFor !== next.ts_ms) {
			this.#calledFor = next.ts_ms;
			this.#call(sequence.nextGroup);
		}
	}

	#call(group: ScheduledStart[]): void {
		const [{ name, class_name }] = group;
		speak(
			group.length > 1 ? t.speechNextClass(class_name, group.length) : t.speechNextDriver(name)
		);
	}

	/** Says once why nothing happens: a class is done, or everyone has started. */
	#explainPause({ lastStarted, waitingClass, noMoreDrivers }: Sequence): void {
		if (this.#pauseExplained) return;
		if (lastStarted && waitingClass.length) {
			speak(t.speechClassDone(lastStarted.class_name, waitingClass[0].class_name));
			this.#pauseExplained = true;
		} else if (noMoreDrivers && this.#calledFor !== null) {
			speak(t.speechNoMoreDrivers);
			this.#pauseExplained = true;
		}
	}

	dispose(): void {
		this.silence();
		closeAudio();
	}
}
