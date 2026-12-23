/** New teams default to a random unused colour, named after it. */
export const RELAY_TEAM_COLORS = [
	{ key: 'red', hex: '#dc2626' },
	{ key: 'blue', hex: '#2563eb' },
	{ key: 'green', hex: '#16a34a' },
	{ key: 'yellow', hex: '#eab308' },
	{ key: 'orange', hex: '#ea580c' },
	{ key: 'purple', hex: '#9333ea' },
	{ key: 'pink', hex: '#db2777' },
	{ key: 'cyan', hex: '#0891b2' },
	{ key: 'black', hex: '#1f2937' },
	{ key: 'white', hex: '#e5e7eb' },
	{ key: 'brown', hex: '#92400e' },
	{ key: 'gray', hex: '#6b7280' }
] as const;

export type RelayTeamColor = (typeof RELAY_TEAM_COLORS)[number];
export type RelayColorKey = RelayTeamColor['key'];

/** A random colour no team uses yet (by hex); any colour once all are taken. */
export function pickTeamColor(
	usedHex: string[],
	random: () => number = Math.random
): RelayTeamColor {
	const used = new Set(usedHex.map((h) => h.toLowerCase()));
	const free = RELAY_TEAM_COLORS.filter((c) => !used.has(c.hex));
	const pool = free.length ? free : RELAY_TEAM_COLORS;
	return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
}
