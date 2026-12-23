import { expect, it } from 'vitest';

import { uniqueTeamName } from './teamNames';

it('numbers a name that is taken', () => {
	expect(uniqueTeamName('Red', [])).toBe('Red');
	expect(uniqueTeamName('Red', ['Red'])).toBe('Red 2');
	expect(uniqueTeamName('Red', ['Red', 'Red 2', 'Blue'])).toBe('Red 3');
});
