import { api } from '$lib/api/apiClient';
import type { Championship, ChampionshipDetail } from '$lib/contracts/championships';
import {
	type ChampionshipEvent,
	initialChampionship
} from '$lib/domain/championships/championshipEvents';
import type { DriverStanding } from '$lib/domain/championships/standings';

/** The championships, and the events and standings of the one being looked at. */
export class ChampionshipAdmin {
	/** Null until loaded. */
	all = $state.raw<Championship[] | null>(null);
	#selectedId = $state<string | null>(null);
	readonly selected = $derived(this.all?.find(({ id }) => id === this.#selectedId) ?? null);
	/** The submitted events, oldest first. */
	events = $state.raw<ChampionshipEvent[]>([]);
	/** Null while loading, and when that failed. */
	standings = $state.raw<DriverStanding[] | null>(null);
	loadFailed = $state(false);
	/** Counts the selections, as only the latest is shown. */
	#selections = 0;

	/** Loads the championships and selects one, unless one is selected already. */
	async load(requestedId: string | null = null): Promise<void> {
		this.all = await api.get<Championship[]>('/api/championship');
		if (this.selected) return;
		const initial = initialChampionship(this.all, requestedId);
		if (initial) await this.select(initial.id);
	}

	async select(id: string): Promise<void> {
		const selection = ++this.#selections;
		if (this.#selectedId !== id) this.events = [];
		this.#selectedId = id;
		this.standings = null;
		this.loadFailed = false;
		const path = `/api/championship/${id}`;
		try {
			const [detail, standings] = await Promise.all([
				api.get<ChampionshipDetail>(path),
				api.get<DriverStanding[]>(`${path}/standings`)
			]);
			// Another one may have been selected while this one was loading.
			if (this.#selections !== selection) return;
			this.events = detail.rallies;
			this.standings = standings;
		} catch (e) {
			if (this.#selections !== selection) return;
			this.loadFailed = true;
			throw e;
		}
	}

	async create(name: string): Promise<void> {
		await api.post('/api/championship', { name });
		await this.load();
	}

	async rename(id: string, name: string): Promise<void> {
		await api.patch(`/api/championship/${id}`, { name });
		await this.load();
	}

	/** Decides whether it is the one the page opens with. */
	async setDefault(id: string, isDefault: boolean): Promise<void> {
		const path = `/api/championship/${id}/default`;
		await (isDefault ? api.put(path) : api.delete(path));
		await this.load();
	}

	async delete(id: string): Promise<void> {
		await api.delete(`/api/championship/${id}`);
		await this.load();
	}

	async removeEvent(id: string, eventId: string): Promise<void> {
		await api.delete(`/api/championship/${id}/rally/${eventId}`);
		await this.select(id);
	}
}
