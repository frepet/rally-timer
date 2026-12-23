import type { DriverType } from '$lib/types';

import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
	const response = await fetch('/api/driver');
	const drivers = (await response.json()) as DriverType[];
	return { drivers };
};
