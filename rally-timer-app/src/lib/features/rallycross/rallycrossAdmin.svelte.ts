import { eventApi, type ApiClient } from '$lib/api/apiClient';
import { latestAnswer } from '$lib/api/latestAnswer';
import type { EventGateChoice, Gate } from '$lib/contracts/gates';
import type {
	HeatSuggestions,
	LiveHeatResponse,
	RallycrossConfig,
	RallycrossState
} from '$lib/contracts/rallycross';
import type { HeatCandidate } from '$lib/domain/rallycross/heatCandidates';
import { eventReadyToSubmit } from '$lib/domain/events/eventRules';
import type { OverallResult } from '$lib/domain/rallycross/heat';
import { getHeatResults } from '$lib/domain/rallycross/heatResults';
import { heatStatus } from '$lib/domain/rallycross/heatStatus';
import { EventDrivers } from '$lib/features/drivers/eventDrivers.svelte';
import { fetchGates } from '$lib/features/gates/gateActions';

import type { AnnouncedHeat } from './finishAnnouncer.svelte';

type EditableConfig = Omit<RallycrossConfig, 'started_at'>;

/** The state behind a rallycross event's admin page, and everything an admin can do to it. */
export class RallycrossAdmin {
	/** Null until loaded. */
	state = $state.raw<RallycrossState | null>(null);
	gates = $state.raw<Gate[]>([]);
	/** Standings over the closed heats. */
	leaderboard = $state.raw<OverallResult[]>([]);
	/** The running heat with its results so far. */
	live = $state.raw<LiveHeatResponse>({ heat: null, results: [] });
	/** Drivers to pick from for the next heat. */
	candidates = $state.raw<HeatCandidate[]>([]);
	/** Suggested line-ups for the next heat, as driver ids. */
	suggestedGroups = $state.raw<number[][]>([]);
	readonly drivers: EventDrivers;

	/** The running heat, otherwise the one that was closed last. */
	readonly latestHeat = $derived.by<AnnouncedHeat | null>(() => {
		const { heat, results } = this.live;
		if (heat) return { id: heat.id, closed: false, results };
		const last = this.state?.heats.findLast(({ closed_at }) => closed_at !== null);
		if (!last) return null;
		return { id: last.id, closed: true, results: getHeatResults(this.leaderboard, last.number) };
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

	readonly refresh = latestAnswer(
		() =>
			Promise.all([
				this.#api.get<RallycrossState>('/api/rallycross'),
				this.#api.get<OverallResult[]>('/api/rallycross/leaderboard'),
				this.#api.get<LiveHeatResponse>('/api/rallycross/live'),
				this.#api.get<HeatSuggestions>('/api/rallycross/suggest-heat')
			]),
		([state, leaderboard, live, suggestions]) => {
			this.state = state;
			this.leaderboard = leaderboard;
			this.live = live;
			this.candidates = suggestions.candidates;
			this.suggestedGroups = suggestions.groups;
		}
	);

	readonly loadGates = latestAnswer(fetchGates, (gates) => (this.gates = gates));

	/** Shows what the server has afterwards, also when the change was refused. */
	async updateConfig(change: Partial<EditableConfig & EventGateChoice>): Promise<void> {
		try {
			await this.#api.patch('/api/rallycross', change);
		} finally {
			await Promise.all([this.refresh(), this.loadGates()]);
		}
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
