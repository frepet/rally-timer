import { t } from '$lib/stores/locale.svelte';

import { UserAction } from './userAction.svelte';

/** A table row that is edited in place, one step from `EditActions` at a time. */
export class RowEditor {
	editing = $state(false);
	readonly #change = new UserAction();

	/** `reload` shows what the server has after a change. */
	constructor(private readonly reload: () => Promise<unknown>) {}

	/** Whether a change is being saved. */
	get busy(): boolean {
		return this.#change.running;
	}

	open(): void {
		this.editing = true;
	}

	readonly cancel = (): void => {
		this.editing = false;
	};

	/** Leaves the row open when the write fails, so nothing has to be typed again. */
	async save(write: () => Promise<unknown>): Promise<void> {
		if (await this.#apply(write, t.saveFailed)) this.cancel();
	}

	async remove(question: string, write: () => Promise<unknown>): Promise<void> {
		if (confirm(question)) await this.#apply(write);
	}

	#apply(write: () => Promise<unknown>, failure?: string): Promise<boolean> {
		return this.#change.run(async () => {
			await write();
			await this.reload();
		}, failure);
	}
}

/** Lets Enter save and Escape cancel in fields that are edited in place. */
export function editKeys(save: () => void, cancel: () => void): (e: KeyboardEvent) => void {
	return (e) => {
		if (e.key === 'Enter') save();
		if (e.key === 'Escape') cancel();
	};
}
