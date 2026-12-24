import { beforeEach, expect, it, vi } from 'vitest';

import { RowEditor, editKeys } from './rowEditor.svelte';

const reload = vi.fn(async () => {});
const write = vi.fn(async () => {});
const refused = async (): Promise<never> => {
	throw new Error('refused');
};
let row: RowEditor;

beforeEach(() => {
	vi.clearAllMocks();
	vi.stubGlobal('alert', vi.fn());
	vi.stubGlobal(
		'confirm',
		vi.fn(() => true)
	);
	row = new RowEditor(reload);
	row.open();
});

it('closes the row once the change is saved and reloaded', async () => {
	await row.save(write);
	expect(write).toHaveBeenCalledBefore(reload);
	expect(row.editing).toBe(false);
});

it('stays open and says why when saving fails', async () => {
	await row.save(refused);
	expect(row.editing).toBe(true);
	expect(alert).toHaveBeenCalledWith(expect.stringContaining('refused'));
	expect(reload).not.toHaveBeenCalled();
});

it('is busy while a change runs', async () => {
	const saving = row.save(write);
	expect(row.busy).toBe(true);
	await saving;
	expect(row.busy).toBe(false);
});

it('removes only after a yes', async () => {
	vi.mocked(confirm).mockReturnValueOnce(false);
	await row.remove('Sure?', write);
	expect(write).not.toHaveBeenCalled();
	await row.remove('Sure?', write);
	expect(confirm).toHaveBeenLastCalledWith('Sure?');
	expect(write).toHaveBeenCalledOnce();
	expect(reload).toHaveBeenCalledOnce();
});

it('saves on Enter and cancels on Escape', () => {
	const [save, cancel] = [vi.fn(), vi.fn()];
	const press = (key: string): void => editKeys(save, cancel)({ key } as KeyboardEvent);
	press('a');
	expect(save).not.toHaveBeenCalled();
	press('Enter');
	expect(save).toHaveBeenCalledOnce();
	expect(cancel).not.toHaveBeenCalled();
	press('Escape');
	expect(cancel).toHaveBeenCalledOnce();
});
