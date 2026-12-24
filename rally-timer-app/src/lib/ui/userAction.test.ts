import { beforeEach, expect, it, vi } from 'vitest';

import { t } from '$lib/stores/locale.svelte';

import { UserAction } from './userAction.svelte';

const alert = vi.fn();
beforeEach(() => {
	alert.mockClear();
	vi.stubGlobal('alert', alert);
});

it('is running until the work is done, and ignores clicks meanwhile', async () => {
	const action = new UserAction();
	let finish = (): void => {};
	const first = action.run(() => new Promise<void>((resolve) => (finish = resolve)));
	const ignored = vi.fn();
	expect(action.running).toBe(true);
	expect(await action.run(ignored)).toBe(false);
	expect(ignored).not.toHaveBeenCalled();
	finish();
	expect(await first).toBe(true);
	expect(action.running).toBe(false);
	expect(alert).not.toHaveBeenCalled();
});

it('tells the user why it failed', async () => {
	const action = new UserAction();
	const failed = await action.run(() => Promise.reject(new Error('Event is locked')), t.saveFailed);
	expect(failed).toBe(false);
	expect(alert).toHaveBeenCalledWith(`${t.saveFailed} Event is locked`);
	expect(action.running).toBe(false);
});
