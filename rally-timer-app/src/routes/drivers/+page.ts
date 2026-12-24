import { error } from '@sveltejs/kit';

import type { Driver } from '$lib/contracts/drivers';
import { t } from '$lib/stores/locale.svelte';

import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }): Promise<{ drivers: Driver[] }> => {
	const response = await fetch('/api/driver');
	if (!response.ok) throw error(response.status, t.driversLoadFailed);
	return { drivers: await response.json() };
};
