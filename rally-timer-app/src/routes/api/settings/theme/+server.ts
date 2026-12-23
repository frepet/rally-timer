import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { sql } from '$lib/server/db';
import { themeUpdateSchema } from '$lib/server/schemas';
import type { SiteTheme } from '$lib/types';

export async function GET(): Promise<Response> {
	const [row] = await sql<{ theme: SiteTheme }[]>`SELECT theme FROM settings WHERE id=1`;
	return json({ theme: row?.theme ?? 'default' });
}

export async function PUT(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const parsed = themeUpdateSchema.safeParse(await event.request.json().catch(() => null));
	if (!parsed.success) throw error(400, 'Invalid theme');
	await sql`UPDATE settings SET theme=${parsed.data.theme} WHERE id=1`;
	return json(parsed.data);
}
