import type { Driver } from '$lib/contracts/drivers';

import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
	const response = await fetch('/api/driver');
	const drivers = (await response.json()) as Driver[];
	return { drivers };
};
