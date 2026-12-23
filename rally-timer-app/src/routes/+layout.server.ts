import { fetchSiteTitle } from '$lib/server/pages/pageQueries';
import { fetchTheme } from '$lib/server/settings/settingsQueries';
import type { SiteTheme } from '$lib/themes/siteTheme';

export async function load(): Promise<{ title: string; theme: SiteTheme }> {
	const [title, theme] = await Promise.all([fetchSiteTitle(), fetchTheme()]);
	return { title, theme };
}
