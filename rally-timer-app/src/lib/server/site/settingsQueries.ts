import { sql } from '$lib/server/db';
import { DEFAULT_THEME, type SiteTheme } from '$lib/themes/siteTheme';

// The settings table holds a single row; migration 013 creates it with this id.
export const SETTINGS_ID = 1;

/** The event shown on the homepage; null when one is picked automatically. */
export async function fetchPinnedEventId(): Promise<number | null> {
	const [row] = await sql<{ pinned_event_id: number | null }[]>`
		SELECT pinned_event_id FROM settings WHERE id = ${SETTINGS_ID}
	`;
	return row?.pinned_event_id ?? null;
}

export async function setPinnedEventId(eventId: number | null): Promise<void> {
	await sql`UPDATE settings SET pinned_event_id = ${eventId} WHERE id = ${SETTINGS_ID}`;
}

export async function fetchTheme(): Promise<SiteTheme> {
	const [row] = await sql<{ theme: SiteTheme }[]>`
		SELECT theme FROM settings WHERE id = ${SETTINGS_ID}
	`;
	return row?.theme ?? DEFAULT_THEME;
}

export async function setTheme(theme: SiteTheme): Promise<void> {
	await sql`UPDATE settings SET theme = ${theme} WHERE id = ${SETTINGS_ID}`;
}
