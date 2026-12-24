import { expect, it } from 'vitest';

import { eventApiUrl } from './eventUrl';

it('scopes API requests and preserves existing query parameters', () => {
	expect(eventApiUrl('/api/bundle', 2)).toBe('/api/bundle?event_id=2');
	expect(eventApiUrl('/api/stage?x=1', 3)).toBe('/api/stage?x=1&event_id=3');
});
