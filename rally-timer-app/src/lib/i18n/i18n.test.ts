import { expect, it } from 'vitest';

import { en, sv } from './index';

// Files are merged into one flat list of texts, where a repeated key would
// silently replace the first.
const files = import.meta.glob<{ sv: object; en: object }>(
	['./*.ts', '!./index.ts', '!./*.test.ts'],
	{
		eager: true
	}
);

it('includes every file, and no key twice', () => {
	const keys = Object.values(files).flatMap((file) => Object.keys(file.sv));
	expect(new Set(keys).size).toBe(keys.length);
	expect(Object.keys(sv).sort()).toEqual(keys.sort());
});

it('has the same texts in both languages', () => {
	expect(Object.keys(en).sort()).toEqual(Object.keys(sv).sort());
});
