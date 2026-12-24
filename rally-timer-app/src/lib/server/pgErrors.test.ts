import { describe, expect, it } from 'vitest';

import { refuseDuplicate, refuseMissing } from './pgErrors';

const failing = (error: Error) => async (): Promise<never> => {
	throw error;
};

describe('refuseDuplicate', () => {
	it('returns what was written', async () => {
		expect(await refuseDuplicate('Taken', async () => 7)).toBe(7);
	});

	it('answers 409 with the message when a unique index is broken', async () => {
		const duplicate = Object.assign(new Error('duplicate key'), { code: '23505' });
		await expect(refuseDuplicate('Taken', failing(duplicate))).rejects.toMatchObject({
			status: 409,
			body: { message: 'Taken' }
		});
	});

	it('passes on every other failure', async () => {
		const failure = Object.assign(new Error('gone'), { code: '57P01' });
		await expect(refuseDuplicate('Taken', failing(failure))).rejects.toBe(failure);
	});
});

it('refuseMissing answers 400 with the message when a foreign key is broken', async () => {
	const missing = Object.assign(new Error('no such row'), { code: '23503' });
	await expect(refuseMissing('Class not found', failing(missing))).rejects.toMatchObject({
		status: 400,
		body: { message: 'Class not found' }
	});
});
