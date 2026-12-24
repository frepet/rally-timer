import { eventApi, type ApiClient } from '$lib/api/apiClient';
import { latestAnswer } from '$lib/api/latestAnswer';
import { playTone } from '$lib/audio/beep';
import { LAP_TONE, OUT_LAP_TONE } from '$lib/audio/tones';
import type { EventGateChoice, Gate } from '$lib/contracts/gates';
import type { TrainingConfig, TrainingState } from '$lib/contracts/training';
import { sum } from '$lib/domain/common/stats';
import { trainingSubmissionError } from '$lib/domain/events/eventRules';
import { newPasses } from '$lib/domain/training/newPasses';
import { fetchGates } from '$lib/features/gates/gateActions';

type EditableConfig = Omit<TrainingConfig, 'started_at'>;

/** The state behind a training's admin page, and everything an admin can do to it. */
export class TrainingAdmin {
	/** Null until loaded. */
	state = $state.raw<TrainingState | null>(null);
	gates = $state.raw<Gate[]>([]);
	readonly canSubmit = $derived.by(
		() =>
			this.state !== null &&
			trainingSubmissionError(
				this.state.gate_id !== null,
				sum(this.state.drivers.map((driver) => driver.lap_count))
			) === null
	);
	readonly #api: ApiClient;

	constructor(readonly eventId: number) {
		this.#api = eventApi(eventId);
	}

	/** Beeps for every lap and started clock since the last time. */
	readonly refresh = latestAnswer(
		() => this.#api.get<TrainingState>('/api/training'),
		(state) => {
			for (const pass of newPasses(this.state?.drivers ?? null, state.drivers))
				playTone(pass === 'lap' ? LAP_TONE : OUT_LAP_TONE);
			this.state = state;
		}
	);

	readonly loadGates = latestAnswer(fetchGates, (gates) => (this.gates = gates));

	/** Shows what the server has afterwards, also when the change was refused. */
	async updateConfig(change: Partial<EditableConfig & EventGateChoice>): Promise<void> {
		try {
			await this.#api.patch('/api/training', change);
		} finally {
			await Promise.all([this.refresh(), this.loadGates()]);
		}
	}

	/** Leaves the laps so far behind and starts a new session. */
	async restart(): Promise<void> {
		await this.#api.delete('/api/training');
		await this.refresh();
	}
}
