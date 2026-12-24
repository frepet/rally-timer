import { beforeEach, expect, it, vi } from 'vitest';

import { latestAnswer } from './latestAnswer';

let answers: PromiseWithResolvers<string>[];
const show = vi.fn();
let refresh: () => Promise<void>;

beforeEach(() => {
	answers = [];
	show.mockClear();
	refresh = latestAnswer(() => {
		const answer = Promise.withResolvers<string>();
		answers.push(answer);
		return answer.promise;
	}, show);
});

it('shows every answer that arrives in order', async () => {
	const runs = [refresh(), refresh()];
	answers[0].resolve('first');
	await runs[0];
	answers[1].resolve('second');
	await runs[1];
	expect(show.mock.calls).toEqual([['first'], ['second']]);
});

it('ignores an answer that arrives after a newer one', async () => {
	const runs = [refresh(), refresh()];
	answers[1].resolve('second');
	await runs[1];
	answers[0].resolve('first');
	await runs[0];
	expect(show.mock.calls).toEqual([['second']]);
});

it('shows an older answer when the newer request fails', async () => {
	const runs = [refresh(), refresh()];
	answers[1].reject(new Error('offline'));
	await expect(runs[1]).rejects.toThrow('offline');
	answers[0].resolve('first');
	await runs[0];
	expect(show.mock.calls).toEqual([['first']]);
});
