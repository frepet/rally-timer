import { eventApi, type ApiClient } from '$lib/api/apiClient';
import type { Gate } from '$lib/contracts/gates';
import type {
	HeatCandidate,
	HeatSuggestions,
	RallycrossConfig,
	RallycrossState
} from '$lib/contracts/rallycross';
import { eventReadyToSubmit } from '$lib/domain/events/eventRules';
import type { OverallResult } from '$lib/domain/rallycross/heat';
import { getHeatResults } from '$lib/domain/rallycross/heatResults';
import { heatStatus } from '$lib/domain/rallycross/heatStatus';
import { EventDrivers } from '$lib/features/drivers/eventDrivers.svelte';
import { fetchGates } from '$lib/features/gates/gateActions';

type EditableConfig = Omit<RallycrossConfig, 'started_at'>;

/** The state behind a rallycross event's admin page, and everything an admin can do to it. */
export class RallycrossAdmin {
	/** Null until loaded. */
	state = $state<RallycrossState | null>(null);
	gates = $state<Gate[]>([]);
	leaderboard = $state<OverallResult[]>([]);
	/** Drivers to pick from for the next heat. */
	candidates = $state<HeatCandidate[]>([]);
	/** Suggested line-ups for the next heat, as driver ids. */
	suggestedGroups = $state<number[][]>([]);
	readonly drivers: EventDrivers;

	readonly activeResults = $derived.by(() => {
		const heat = this.state?.active_heat;
		return heat ? getHeatResults(this.leaderboard, heat.number) : [];
	});
	readonly pendingHeat = $derived(this.state?.heats.find((heat) => heatStatus(heat) === 'pending'));
	readonly canSubmit = $derived.by(
		() =>
			this.state !== null &&
			eventReadyToSubmit(
				this.state.heats.map((heat) => heat.closed_at !== null),
				this.state.gate_id !== null
			)
	);
	readonly #api: ApiClient;

	constructor(readonly eventId: number) {
		this.#api = eventApi(eventId);
		this.drivers = new EventDrivers(eventId);
	}

	readonly refresh = async (): Promise<void> => {
		const [state, leaderboard, suggestions] = await Promise.all([
			this.#api.get<RallycrossState>('/api/rallycross'),
			this.#api.get<OverallResult[]>('/api/rallycross/leaderboard'),
			this.#api.get<HeatSuggestions>('/api/rallycross/suggest-heat')
		]);
		this.state = state;
		this.leaderboard = leaderboard;
		this.candidates = suggestions.standings;
		this.suggestedGroups = suggestions.groups;
	};

	async loadGates(): Promise<void> {
		this.gates = await fetchGates();
	}

	async updateConfig(change: Partial<EditableConfig>): Promise<void> {
		await this.#api.patch('/api/rallycross', change);
		await Promise.all([this.refresh(), this.loadGates()]);
	}

	/** Removes every heat. */
	async clear(): Promise<void> {
		await this.#api.delete('/api/rallycross');
		await this.refresh();
	}

	async createHeat(driverIds: number[]): Promise<void> {
		await this.#api.post('/api/rallycross/heat', { driver_ids: driverIds });
		await this.refresh();
	}

	async startHeat(heatId: number): Promise<void> {
		await this.#api.post(`/api/rallycross/heat/${heatId}/start`);
		await this.refresh();
	}

	async closeHeat(heatId: number): Promise<void> {
		await this.#api.post(`/api/rallycross/heat/${heatId}/close`);
		await this.refresh();
	}

	/** Closes a heat that was not timed, with the finishing order entered by hand. */
	async closeHeatByHand(heatId: number, finishOrder: number[]): Promise<void> {
		await this.#api.post(`/api/rallycross/heat/${heatId}/close-manual`, {
			finish_order: finishOrder
		});
		await this.refresh();
	}

	async deleteHeat(heatId: number): Promise<void> {
		await this.#api.delete(`/api/rallycross/heat/${heatId}`);
		await this.refresh();
	}
}
