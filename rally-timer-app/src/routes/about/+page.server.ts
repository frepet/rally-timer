import { loadPage, type RenderedPage } from '$lib/server/pages/pageQueries';

export function load(): Promise<RenderedPage> {
	return loadPage('about');
}
