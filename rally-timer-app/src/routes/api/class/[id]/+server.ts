import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { deleteClass, updateClass } from '$lib/server/drivers/classQueries';
import { readBody } from '$lib/server/http/body';
import { requireId } from '$lib/server/http/params';
import { isPgError, PG_FOREIGN_KEY_VIOLATION, PG_UNIQUE_VIOLATION } from '$lib/server/pgErrors';
import { classUpdateSchema } from '$lib/server/schemas/drivers';

const NOT_FOUND = 'Class not found';

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireId(event.params.id);
	const update = await readBody(event, classUpdateSchema);
	try {
		const updated = await updateClass(id, update);
		if (!updated) throw error(404, NOT_FOUND);
		return json(updated);
	} catch (e) {
		if (isPgError(e, PG_UNIQUE_VIOLATION))
			throw error(409, 'A class with that name already exists');
		throw e;
	}
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	try {
		if (!(await deleteClass(requireId(event.params.id)))) throw error(404, NOT_FOUND);
		return new Response(null, { status: 204 });
	} catch (e) {
		if (isPgError(e, PG_FOREIGN_KEY_VIOLATION))
			throw error(409, 'Class has drivers and cannot be deleted');
		throw e;
	}
}
