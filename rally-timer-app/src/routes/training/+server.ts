import { redirect } from '@sveltejs/kit';

/** Old links to this page: every type of event is now in one list. */
export function GET(): never {
	redirect(307, '/events');
}
