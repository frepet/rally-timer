import { expect, it } from 'vitest';

import { startSequenceError } from './stageRules';

it('starts classes only on an open stage', () => {
	expect(startSequenceError({ is_closed: false })).toBeNull();
	expect(startSequenceError({ is_closed: true })).toBeTruthy();
});
