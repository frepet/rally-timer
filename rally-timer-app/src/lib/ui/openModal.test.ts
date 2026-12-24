import { expect, it } from 'vitest';

import { OpenModal } from './openModal.svelte';

it('stays open when the dialog reports that it opened, and closes when it closed', () => {
	const modal = new OpenModal<'clear'>();
	modal.name = 'clear';
	modal.setOpen(true);
	expect(modal.name).toBe('clear');
	modal.setOpen(false);
	expect(modal.name).toBeNull();
});
