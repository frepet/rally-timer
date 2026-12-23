import { requireId } from '$lib/server/http/params';
import { fetchStageName } from '$lib/server/rally/stageQueries';

import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({
	params
}): Promise<{ stageId: number; stageName: string }> => {
	const stageId = requireId(params.stageId);
	return { stageId, stageName: await fetchStageName(stageId) };
};
