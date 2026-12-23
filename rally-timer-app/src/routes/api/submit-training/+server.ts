import type { RequestEvent } from '@sveltejs/kit';

import { submitEvent } from '$lib/server/submission/submitEvent';
import { prepareTrainingSubmission } from '$lib/server/submission/submitTraining';

export async function POST(event: RequestEvent): Promise<Response> {
	return submitEvent(event, 'training', prepareTrainingSubmission);
}
