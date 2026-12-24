import { error, json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { deleteDriver, updateDriver } from '$lib/server/drivers/driverQueries';
import { readBody } from '$lib/server/http/body';
import { requireId } from '$lib/server/http/params';
import { driverUpdateSchema } from '$lib/server/schemas/drivers';
import { inTransaction } from '$lib/server/transaction';

const NOT_FOUND = 'Driver not found';

export async function PATCH(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const id = requireId(event.params.id);
	const update = await readBody(event, driverUpdateSchema);
	const driver = await inTransaction((tx) => updateDriver(tx, id, update));
	if (!driver) throw error(404, NOT_FOUND);
	return json(driver);
}

export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	if (!(await deleteDriver(requireId(event.params.id)))) throw error(404, NOT_FOUND);
	return new Response(null, { status: 204 });
}
