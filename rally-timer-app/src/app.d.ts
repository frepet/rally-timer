// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		interface Error {
			message: string;
			/** Finds the logged details of an unexpected error. */
			id?: string;
			/** What was wrong with the request body, per field. */
			errors?: { formErrors: string[]; fieldErrors: Record<string, string[] | undefined> };
		}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
