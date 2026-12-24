import { t } from '$lib/stores/locale.svelte';

import { UserAction } from './userAction.svelte';

/**
 * Saves a value every time it changes, one write at a time. What it is changed
 * to while a write is running is saved afterwards; steps in between are skipped.
 */
export class AutoSave<T> {
	readonly #action = new UserAction();
	#next: { value: T } | null = null;

	constructor(private readonly write: (value: T) => Promise<unknown>) {}

	get running(): boolean {
		return this.#action.running;
	}

	/** Returns whether the value is saved or, during another write, waits to be. */
	async save(value: T): Promise<boolean> {
		this.#next = { value };
		return this.running || this.#action.run(() => this.#writeAll(), t.saveFailed);
	}

	async #writeAll(): Promise<void> {
		while (this.#next) {
			const { value } = this.#next;
			this.#next = null;
			try {
				await this.write(value);
			} catch (e) {
				// A failure only matters if nothing newer is going to replace it.
				if (!this.#next) throw e;
			}
		}
	}
}
