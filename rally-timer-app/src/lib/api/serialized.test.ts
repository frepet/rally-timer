import { expect, it, vi } from 'vitest';

import { serialized } from './serialized';

it('never runs twice at the same time, but once more afterwards', async () => {
	const finish: (() => void)[] = [];
	const work = vi.fn(() => new Promise<void>((resolve) => finish.push(resolve)));
	const run = serialized(work);
	const done = run();
	run();
	run();
	expect(work).toHaveBeenCalledTimes(1);
	finish[0]();
	await vi.waitFor(() => expect(work).toHaveBeenCalledTimes(2));
	finish[1]();
	await done;
	expect(work).toHaveBeenCalledTimes(2);
});

it('can run again after a failure', async () => {
	const work = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
	const run = serialized(work);
	await expect(run()).rejects.toThrow('offline');
	await run();
	expect(work).toHaveBeenCalledTimes(2);
});

it('still runs once more when the run that was asked during fails', async () => {
	const work = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue(undefined);
	const run = serialized(work);
	const done = run();
	run();
	await done;
	expect(work).toHaveBeenCalledTimes(2);
});
