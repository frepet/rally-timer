import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { readBody } from '$lib/server/http/body';
import { fetchPageContent, updatePageContent } from '$lib/server/pages/pageQueries';
import { pageSchema } from '$lib/server/schemas/site';

const NOT_FOUND = 'Page not found';

export async function GET({ params }: RequestEvent): Promise<Response> {
	const content = await fetchPageContent(params.slug ?? '');
	if (content === null) throw error(404, NOT_FOUND);
	return json({ content });
}

export async function PUT(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const slug = event.params.slug ?? '';
	const { content } = await readBody(event, pageSchema);
	if (!(await updatePageContent(slug, content))) throw error(404, NOT_FOUND);
	return json({ slug, content });
}
