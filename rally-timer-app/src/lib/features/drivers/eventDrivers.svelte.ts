import { api } from '$lib/api/apiClient';
import { latestAnswer } from '$lib/api/latestAnswer';
import type { EventDriver, EventDriversResponse } from '$lib/contracts/events';
import { participantIdsAfterToggle } from '$lib/domain/events/participants';

/** Every known driver, and which of them take part in one event. */
export class EventDrivers {
	all = $state.raw<EventDriver[]>([]);
	readonly #path: string;

	constructor(eventId: number) {
		this.#path = `/api/events/${eventId}/participants`;
	}

	readonly load = latestAnswer(
		() => api.get<EventDriversResponse>(this.#path),
		({ drivers }) => (this.all = drivers)
	);

	async setActive(driverId: number, active: boolean): Promise<void> {
		await api.put(this.#path, {
			driver_ids: participantIdsAfterToggle(this.all, driverId, active)
		});
		await this.load();
	}
}
