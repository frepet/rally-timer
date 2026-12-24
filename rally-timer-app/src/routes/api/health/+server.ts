import { json } from '@sveltejs/kit';

import { pingDatabase } from '$lib/server/db';

export async function GET(): Promise<Response> {
	try {
		await pingDatabase();
		return json({ status: 'ok' });
	} catch {
		return json({ status: 'unhealthy' }, { status: 503 });
	}
}
