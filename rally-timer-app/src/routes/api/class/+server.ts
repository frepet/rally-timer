import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { createClass, listClasses } from '$lib/server/drivers/classQueries';
import { readBody } from '$lib/server/http/body';
import { isPgError, PG_UNIQUE_VIOLATION } from '$lib/server/pgErrors';
import { classCreateSchema } from '$lib/server/schemas/drivers';

export async function GET(): Promise<Response> {
	return json(await listClasses());
}

export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const { name, start_priority } = await readBody(event, classCreateSchema);
	try {
		return json(await createClass(name, start_priority), { status: 201 });
	} catch (e) {
		if (isPgError(e, PG_UNIQUE_VIOLATION))
			throw error(409, 'A class with that name already exists');
		throw e;
	}
}
