import { json, type RequestEvent } from '@sveltejs/kit';

import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import {
	createChampionship,
	listChampionships
} from '$lib/server/championships/championshipQueries';
import { readBody } from '$lib/server/http/body';
import { championshipSchema } from '$lib/server/schemas/championships';

export async function GET(): Promise<Response> {
	return json(await listChampionships());
}

export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const { name } = await readBody(event, championshipSchema);
	return json(await createChampionship(name), { status: 201 });
}
