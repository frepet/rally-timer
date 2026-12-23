import type { RequestEvent } from '@sveltejs/kit';

import { submitEvent } from '$lib/server/submission/submitEvent';
import { prepareRallySubmission } from '$lib/server/submission/submitRally';

export async function POST(event: RequestEvent): Promise<Response> {
	return submitEvent(event, 'rally', prepareRallySubmission);
}
