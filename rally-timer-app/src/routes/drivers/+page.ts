import { error } from '@sveltejs/kit';

import type { Driver } from '$lib/contracts/drivers';

import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }): Promise<{ drivers: Driver[] }> => {
	const response = await fetch('/api/driver');
	if (!response.ok) throw error(response.status, 'The drivers could not be loaded');
	return { drivers: await response.json() };
};
