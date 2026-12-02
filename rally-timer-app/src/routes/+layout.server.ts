import { sql } from '$lib/server/db';
import type { SiteTheme } from '$lib/types';

export async function load(): Promise<{ title: string; theme: SiteTheme }> {
	const [[row], [settings]] = await Promise.all([
		sql`SELECT content FROM pages WHERE slug = 'title'`,
		sql<{ theme: SiteTheme }[]>`SELECT theme FROM settings WHERE id = 1`
	]);
	return {
		title: (row?.content as string) ?? 'Rally Timer',
		theme: settings?.theme ?? 'default'
	};
}
