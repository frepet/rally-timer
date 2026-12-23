import { error } from '@sveltejs/kit';
import { marked } from 'marked';

import { sql } from '$lib/server/db';

const TITLE_SLUG = 'title';
const DEFAULT_TITLE = 'Rally Timer';

/** The markdown of an editable page; null when there is no such page. */
export async function fetchPageContent(slug: string): Promise<string | null> {
	const [page] = await sql<{ content: string }[]>`SELECT content FROM pages WHERE slug = ${slug}`;
	return page?.content ?? null;
}

/** Returns whether the page exists. */
export async function updatePageContent(slug: string, content: string): Promise<boolean> {
	const updated = await sql`
		UPDATE pages SET content = ${content}, updated_at = ${Date.now()} WHERE slug = ${slug}
		RETURNING slug
	`;
	return updated.length > 0;
}

/** The site's name, which admins edit like a page. */
export async function fetchSiteTitle(): Promise<string> {
	return (await fetchPageContent(TITLE_SLUG)) ?? DEFAULT_TITLE;
}

export type RenderedPage = { slug: string; content: string; html: string };

/** Data of a route that shows one editable page. */
export async function loadPage(slug: string): Promise<RenderedPage> {
	const content = await fetchPageContent(slug);
	if (content === null) throw error(404, 'Page not found');
	return { slug, content, html: marked.parse(content, { async: false }) };
}
