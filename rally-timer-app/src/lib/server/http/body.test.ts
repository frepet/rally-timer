import { expect, it } from 'vitest';
import { z } from 'zod';

import { readBody, readSignedBody } from './body';

const schema = z.object({ name: z.string() });
const requestWith = (body: string) => ({
	request: new Request('http://test/', { method: 'POST', body })
});

it('returns the validated body without unknown fields', async () => {
	const body = await readBody(requestWith('{"name":"SS1","extra":1}'), schema);
	expect(body).toEqual({ name: 'SS1' });
});

it('answers 400 to text that is not JSON', async () => {
	await expect(readBody(requestWith('{'), schema)).rejects.toMatchObject({
		status: 400,
		body: { message: 'Invalid JSON' }
	});
});

it('answers 400 with what is wrong per field', async () => {
	await expect(readBody(requestWith('{"name":1}'), schema, 'Bad stage')).rejects.toMatchObject({
		status: 400,
		body: {
			message: expect.stringMatching(/^Bad stage \(name: .+\)$/),
			errors: { fieldErrors: { name: [expect.any(String)] } }
		}
	});
});

it('gives the exact text of a signed body', async () => {
	const text = '{ "name": "SS1" }';
	expect(await readSignedBody(requestWith(text), schema)).toEqual({ text, body: { name: 'SS1' } });
});
