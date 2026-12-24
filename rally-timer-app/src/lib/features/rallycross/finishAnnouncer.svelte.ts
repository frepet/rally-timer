import { primeSpeech, speak } from '$lib/audio/speech';
import type { HeatResult } from '$lib/domain/rallycross/heat';
import { newFinishers } from '$lib/domain/rallycross/heatResults';
import { t } from '$lib/stores/locale.svelte';

export type AnnouncedHeat = { id: number; closed: boolean; results: HeatResult[] };

/** Speaks the name and position of drivers as they finish a heat. */
export class FinishAnnouncer {
	enabled = $state(false);
	#heatId: number | null = null;
	#announced: number[] = [];

	/**
	 * Call it from a user gesture, or the browser stays silent. Drivers who have
	 * already finished `heat` are not announced.
	 */
	enable(heat?: Pick<AnnouncedHeat, 'id' | 'results'>): void {
		primeSpeech();
		this.#heatId = heat?.id ?? null;
		this.#announced = heat
			? newFinishers(heat.results, []).map((finisher) => finisher.driver_id)
			: [];
		this.enabled = true;
	}

	disable(): void {
		this.enabled = false;
	}

	/**
	 * Announces whoever has finished since the last call. A heat closes itself as
	 * its last driver finishes, so a closed heat is announced too if it was followed
	 * while it was running.
	 */
	announce(heat: AnnouncedHeat): void {
		if (!this.enabled) return;
		if (heat.id !== this.#heatId) {
			if (heat.closed) return;
			this.#heatId = heat.id;
			this.#announced = [];
		}
		for (const finisher of newFinishers(heat.results, this.#announced)) {
			this.#announced.push(finisher.driver_id);
			speak(t.speechHeatFinisher(finisher.driver_name, finisher.position));
		}
	}
}
