import { error } from '@sveltejs/kit';

import type { SubmittedRallyDetail } from '$lib/contracts/submittedRallies';

import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }): Promise<SubmittedRallyDetail> => {
	const response = await fetch(`/api/submitted-rally/${params.id}`);
	if (!response.ok) throw error(response.status, 'Rally not found');
	return response.json();
};
