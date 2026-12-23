import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { UserAction } from './userAction.svelte';

beforeEach(() => void vi.stubGlobal('alert', vi.fn()));
afterEach(() => void vi.unstubAllGlobals());

it('is running until the work is done, and ignores clicks meanwhile', async () => {
	const action = new UserAction();
	const { promise, resolve } = Promise.withResolvers<void>();
	const first = action.run(() => promise);
	expect(action.running).toBe(true);
	const second = vi.fn();
	expect(await action.run(second)).toBe(false);
	expect(second).not.toHaveBeenCalled();
	resolve();
	expect(await first).toBe(true);
	expect(action.running).toBe(false);
});

it('tells the user why it failed and can be tried again', async () => {
	const action = new UserAction();
	const failing = async (): Promise<never> => {
		throw new Error('Event is locked');
	};
	expect(await action.run(failing, 'Could not save:')).toBe(false);
	expect(alert).toHaveBeenCalledWith('Could not save: Event is locked');
	expect(await action.run(async () => {})).toBe(true);
});
