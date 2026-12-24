import { error } from '@sveltejs/kit';

const FOREIGN_KEY_VIOLATION = '23503';
const UNIQUE_VIOLATION = '23505';

/** Runs a write; one that fails with the PostgreSQL error `code` is answered with `status`. */
async function refuse<T>(
	code: string,
	status: number,
	message: string,
	write: () => Promise<T>
): Promise<T> {
	try {
		return await write();
	} catch (e) {
		if (e instanceof Error && 'code' in e && e.code === code) throw error(status, message);
		throw e;
	}
}

/** Runs a write; one that breaks a unique index is refused with 409 and the message. */
export function refuseDuplicate<T>(message: string, write: () => Promise<T>): Promise<T> {
	return refuse(UNIQUE_VIOLATION, 409, message, write);
}

/** Runs a write; one that refers to a row that does not exist is refused with 400 and the message. */
export function refuseMissing<T>(message: string, write: () => Promise<T>): Promise<T> {
	return refuse(FOREIGN_KEY_VIOLATION, 400, message, write);
}
