import { error } from '@sveltejs/kit';

import type { SubmittedRallyDetail } from '$lib/contracts/submittedRallies';
import { t } from '$lib/stores/locale.svelte';

import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }): Promise<SubmittedRallyDetail> => {
	const response = await fetch(`/api/submitted-rally/${params.id}`);
	if (!response.ok) throw error(response.status, t.submittedEventNotFound);
	return response.json();
};
