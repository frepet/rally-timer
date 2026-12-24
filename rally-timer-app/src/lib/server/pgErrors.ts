import { error } from '@sveltejs/kit';

const UNIQUE_VIOLATION = '23505';

/** Runs a write; one that breaks a unique index is refused with 409 and the message. */
export async function refuseDuplicate<T>(message: string, write: () => Promise<T>): Promise<T> {
	try {
		return await write();
	} catch (e) {
		if (e instanceof Error && 'code' in e && e.code === UNIQUE_VIOLATION) throw error(409, message);
		throw e;
	}
}
