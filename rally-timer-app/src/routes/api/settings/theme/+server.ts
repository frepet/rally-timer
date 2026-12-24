import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { readBody } from '$lib/server/http/body';
import { themeSchema } from '$lib/server/schemas/site';
import { setTheme } from '$lib/server/site/settingsQueries';

export async function PUT(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const { theme } = await readBody(event, themeSchema, 'Invalid theme');
	await setTheme(theme);
	return json({ theme });
}
