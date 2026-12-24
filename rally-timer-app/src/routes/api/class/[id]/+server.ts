import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { deleteClass, updateClass } from '$lib/server/classes/classQueries';
import { readBody } from '$lib/server/http/body';
import { requireId } from '$lib/server/http/params';
import { classUpdateSchema } from '$lib/server/schemas/classes';

const NOT_FOUND = 'Class not found';

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireId(event.params.id);
	const updated = await updateClass(id, await readBody(event, classUpdateSchema));
	if (!updated) throw error(404, NOT_FOUND);
	return json(updated);
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	if (!(await deleteClass(requireId(event.params.id)))) throw error(404, NOT_FOUND);
	return new Response(null, { status: 204 });
}
