import { eventApi, type ApiClient } from '$lib/api/apiClient';
import { latestAnswer } from '$lib/api/latestAnswer';
import type { EventGateChoice, Gate } from '$lib/contracts/gates';
import type { RelayConfig, RelayState, RelayTeam } from '$lib/contracts/relay';
import {
	relayStartBlocker,
	type RelayStartBlocker,
	relayTeamDeleteError
} from '$lib/domain/relay/adminRules';
import { unassignedDrivers } from '$lib/domain/relay/unassignedDrivers';
import { EventDrivers } from '$lib/features/drivers/eventDrivers.svelte';
import { fetchGates } from '$lib/features/gates/gateActions';

type EditableConfig = Omit<RelayConfig, 'started_at' | 'closed_at'>;

/** The state behind a relay's admin page, and everything an admin can do to it. */
export class RelayAdmin {
	/** Null until loaded. */
	state = $state.raw<RelayState | null>(null);
	gates = $state.raw<Gate[]>([]);
	readonly drivers: EventDrivers;

	/** Active drivers without a team. */
	readonly unassigned = $derived.by(() =>
		unassignedDrivers(this.drivers.all, this.state?.teams ?? [])
	);
	/** Why the race can't start yet; null when it can. */
	readonly startBlocker = $derived.by((): RelayStartBlocker | null =>
		this.state === null
			? null
			: relayStartBlocker(
					this.state,
					this.state.teams.map((team) => team.members.length)
				)
	);
	readonly #api: ApiClient;

	constructor(readonly eventId: number) {
		this.#api = eventApi(eventId);
		this.drivers = new EventDrivers(eventId);
	}

	readonly refresh = latestAnswer(
		() => this.#api.get<RelayState>('/api/relay'),
		(state) => (this.state = state)
	);

	readonly loadGates = latestAnswer(fetchGates, (gates) => (this.gates = gates));

	/** Shows what the server has afterwards, also when the change was refused. */
	async #change(request: Promise<unknown>): Promise<void> {
		try {
			await request;
		} finally {
			await this.refresh();
		}
	}

	async connectGate(choice: EventGateChoice): Promise<void> {
		try {
			await this.updateConfig(choice);
		} finally {
			await this.loadGates();
		}
	}

	updateConfig(change: Partial<EditableConfig & EventGateChoice>): Promise<void> {
		return this.#change(this.#api.patch('/api/relay', change));
	}

	addTeam(name: string, color: string): Promise<void> {
		return this.#change(this.#api.post('/api/relay/teams', { name, color }));
	}

	updateTeam(teamId: number, change: Partial<Pick<RelayTeam, 'name' | 'color'>>): Promise<void> {
		return this.#change(this.#api.patch(`/api/relay/teams/${teamId}`, change));
	}

	canDeleteTeam(team: RelayTeam): boolean {
		return this.state !== null && relayTeamDeleteError(this.state, team.members.length) === null;
	}

	deleteTeam(teamId: number): Promise<void> {
		return this.#change(this.#api.delete(`/api/relay/teams/${teamId}`));
	}

	/** Moves a driver to a team, or out of theirs when `teamId` is null. */
	placeDriver(driverId: number, teamId: number | null): Promise<void> {
		return this.#change(
			this.#api.put('/api/relay/members', { driver_id: driverId, team_id: teamId })
		);
	}

	start(): Promise<void> {
		return this.#change(this.#api.post('/api/relay/start'));
	}

	resetStart(): Promise<void> {
		return this.#change(this.#api.delete('/api/relay/start'));
	}

	end(): Promise<void> {
		return this.#change(this.#api.post('/api/relay/end'));
	}

	resume(): Promise<void> {
		return this.#change(this.#api.delete('/api/relay/end'));
	}
}
