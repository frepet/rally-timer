import type { RequestEvent } from '@sveltejs/kit';

import { submitEvent } from '$lib/server/submission/submitEvent';
import { prepareRallycrossSubmission } from '$lib/server/submission/submitRallycross';

export async function POST(event: RequestEvent): Promise<Response> {
	return submitEvent(event, 'rallycross', prepareRallycrossSubmission);
}
