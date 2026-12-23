import { describe, expect, it } from 'vitest';

import { pickTeamColor, RELAY_TEAM_COLORS } from './teamColors';

describe('pickTeamColor', () => {
	it('picks an unused colour', () => {
		const used = RELAY_TEAM_COLORS.slice(1).map((c) => c.hex.toUpperCase());
		expect(pickTeamColor(used, () => 0.99).key).toBe(RELAY_TEAM_COLORS[0].key);
	});
	it('falls back to any colour when all are used', () => {
		const used = RELAY_TEAM_COLORS.map((c) => c.hex);
		expect(RELAY_TEAM_COLORS).toContainEqual(pickTeamColor(used, () => 0.999999));
		expect(pickTeamColor(used, () => 0).key).toBe(RELAY_TEAM_COLORS[0].key);
	});
});
