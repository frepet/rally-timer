import { beforeEach, expect, it, vi } from 'vitest';

import { AutoSave } from './autoSave.svelte';

const alert = vi.fn();
let writes: { value: number; done: PromiseWithResolvers<void> }[];
let autoSave: AutoSave<number>;

/** Lets everything that waits for a finished write run. */
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

beforeEach(() => {
	alert.mockClear();
	vi.stubGlobal('alert', alert);
	writes = [];
	autoSave = new AutoSave((value) => {
		const done = Promise.withResolvers<void>();
		writes.push({ value, done });
		return done.promise;
	});
});

it('saves what a value was last changed to during a write, skipping the steps before', async () => {
	const first = autoSave.save(4);
	expect(await autoSave.save(5)).toBe(true);
	expect(await autoSave.save(6)).toBe(true);
	writes[0].done.resolve();
	await settle();
	expect(autoSave.running).toBe(true);
	writes[1].done.resolve();
	expect(await first).toBe(true);
	expect(writes.map(({ value }) => value)).toEqual([4, 6]);
	expect(autoSave.running).toBe(false);
});

it('tells when a write fails', async () => {
	const saved = autoSave.save(4);
	writes[0].done.reject(new Error('Event is locked'));
	expect(await saved).toBe(false);
	expect(alert).toHaveBeenCalledOnce();
});

it('ignores a failure when a newer value is saved after it', async () => {
	const saved = autoSave.save(-1);
	autoSave.save(1);
	writes[0].done.reject(new Error('Too low'));
	await settle();
	writes[1].done.resolve();
	expect(await saved).toBe(true);
	expect(alert).not.toHaveBeenCalled();
});
