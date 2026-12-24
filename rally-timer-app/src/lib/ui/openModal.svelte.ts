/**
 * Which one of a component's dialogs is open, at most one at a time. Use it as
 * `bind:open={() => modal.name === 'clear', modal.setOpen}`.
 */
export class OpenModal<Name extends string> {
	name = $state<Name | null>(null);

	readonly close = (): void => {
		this.name = null;
	};

	/** What a dialog reports about itself: also that it has opened, which is no news. */
	readonly setOpen = (open: boolean): void => {
		if (!open) this.close();
	};
}
