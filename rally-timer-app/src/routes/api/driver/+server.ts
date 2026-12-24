import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { createDriver, listDrivers } from '$lib/server/drivers/driverQueries';
import { readBody } from '$lib/server/http/body';
import { driverCreateSchema } from '$lib/server/schemas/drivers';
import { inTransaction } from '$lib/server/transaction';

export async function GET(): Promise<Response> {
	return json(await listDrivers());
}

export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const driver = await readBody(event, driverCreateSchema);
	return json(await inTransaction((tx) => createDriver(tx, driver)), { status: 201 });
}
