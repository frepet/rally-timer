import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { readBody } from '$lib/server/http/body';
import { updatePageContent } from '$lib/server/site/pageQueries';
import { pageSchema } from '$lib/server/schemas/site';

export async function PUT(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const slug = event.params.slug ?? '';
	const { content } = await readBody(event, pageSchema);
	if (!(await updatePageContent(slug, content))) throw error(404, 'Page not found');
	return json({ slug, content });
}
