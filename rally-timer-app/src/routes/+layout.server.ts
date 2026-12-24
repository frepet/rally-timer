import { SITE_DATA } from '$lib/features/site/siteData';
import { fetchSiteTitle } from '$lib/server/pages/pageQueries';
import { fetchTheme } from '$lib/server/settings/settingsQueries';
import type { SiteTheme } from '$lib/themes/siteTheme';

import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({
	depends
}): Promise<{ title: string; theme: SiteTheme }> => {
	depends(SITE_DATA);
	const [title, theme] = await Promise.all([fetchSiteTitle(), fetchTheme()]);
	return { title, theme };
};
