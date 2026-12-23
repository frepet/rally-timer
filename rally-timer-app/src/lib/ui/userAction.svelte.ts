import { untrack } from 'svelte';

import { t } from '$lib/stores/locale.svelte';

export function errorMessage(e: unknown): string {
	return e instanceof Error ? e.message : String(e);
}

export function failureText(what: string, e: unknown): string {
	return `${what} ${errorMessage(e)}`;
}

/**
 * Something the user does with a button. While it runs, `running` is true and
 * further clicks are ignored; if it fails, the user is told why.
 */
export class UserAction {
	#running = $state(false);

	get running(): boolean {
		return this.#running;
	}

	/** Returns whether the work succeeded. */
	async run(work: () => Promise<unknown>, failure = t.actionFailed): Promise<boolean> {
		// Untracked, so that an effect starting an action does not run again when it ends.
		if (untrack(() => this.#running)) return false;
		this.#running = true;
		try {
			await work();
			return true;
		} catch (e) {
			alert(failureText(failure, e));
			return false;
		} finally {
			this.#running = false;
		}
	}
}
