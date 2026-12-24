import { eventApi, type ApiClient } from '$lib/api/apiClient';
import { latestAnswer } from '$lib/api/latestAnswer';
import type { Gate } from '$lib/contracts/gates';
import type {
	MissingDnfsResponse,
	RallyBundle,
	StageCloseResponse,
	StageSummary
} from '$lib/contracts/rally';
import { eventReadyToSubmit } from '$lib/domain/events/eventRules';
import { listDnfs, type DnfEntry } from '$lib/domain/rally/dnfEntries';
import { EventDrivers } from '$lib/features/drivers/eventDrivers.svelte';
import { fetchGates } from '$lib/features/gates/gateActions';

/** The state behind a rally's admin page, and everything an admin can do to it. */
export class RallyAdmin {
	/** Null until loaded. */
	stages = $state.raw<StageSummary[] | null>(null);
	gates = $state.raw<Gate[]>([]);
	dnfs = $state.raw<DnfEntry[]>([]);
	readonly drivers: EventDrivers;
	readonly canSubmit = $derived.by(() =>
		eventReadyToSubmit(
			(this.stages ?? []).map((stage) => stage.is_closed),
			this.gates.some((gate) => gate.assigned_event_id === this.eventId)
		)
	);
	readonly #api: ApiClient;

	constructor(readonly eventId: number) {
		this.#api = eventApi(eventId);
		this.drivers = new EventDrivers(eventId);
	}

	readonly refresh = async (): Promise<void> => {
		await Promise.all([this.#loadStages(), this.loadGates(), this.#loadDnfs()]);
	};

	readonly #loadStages = latestAnswer(
		() => this.#api.get<StageSummary[]>('/api/stage'),
		(stages) => (this.stages = stages)
	);

	readonly loadGates = latestAnswer(fetchGates, (gates) => (this.gates = gates));

	readonly #loadDnfs = latestAnswer(
		() => this.#api.get<RallyBundle>('/api/bundle'),
		(bundle) => (this.dnfs = listDnfs(bundle))
	);

	async addStage(name: string): Promise<void> {
		await this.#api.post('/api/stage', { name });
		await this.#loadStages();
	}

	async renameStage(stageId: number, name: string): Promise<void> {
		await this.#api.patch(`/api/stage/${stageId}`, { name });
		await this.#loadStages();
	}

	async deleteStage(stageId: number): Promise<void> {
		await this.#api.delete(`/api/stage/${stageId}`);
		await this.refresh();
	}

	async closeStage(stageId: number): Promise<StageCloseResponse> {
		const result = await this.#api.post<StageCloseResponse>(`/api/stage/${stageId}/close`);
		await this.refresh();
		return result;
	}

	/** Replaces a DNF with an estimated time, which is returned. */
	async fixDnf({ driver_tag, stage_id }: DnfEntry): Promise<number> {
		const { estimated_ms } = await this.#api.post<{ estimated_ms: number }>('/api/fix-dnf', {
			driver_tag,
			stage_id
		});
		await this.#loadDnfs();
		return estimated_ms;
	}

	async addMissingDnfs(): Promise<MissingDnfsResponse> {
		const added = await this.#api.post<MissingDnfsResponse>('/api/add-missing-dnfs');
		await this.#loadDnfs();
		return added;
	}

	async clear(): Promise<void> {
		await this.#api.delete('/api/clear-rally');
		await this.refresh();
	}
}
