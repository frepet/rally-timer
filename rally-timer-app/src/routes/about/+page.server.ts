import { loadPage, type RenderedPage } from '$lib/server/site/pageQueries';

export function load(): Promise<RenderedPage> {
	return loadPage('about');
}
