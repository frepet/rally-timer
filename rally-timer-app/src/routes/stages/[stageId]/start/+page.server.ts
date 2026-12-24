import { loadStagePage, type StagePage } from '$lib/server/rally/stageQueries';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params }): Promise<StagePage> =>
	loadStagePage(params.stageId);
