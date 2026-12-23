import { eventApiUrl } from './eventUrl';
import { kcFetch } from './kcFetch';

/** An answer other than 2xx, with the server's own explanation as message. */
export class ApiError extends Error {
	constructor(
		message: string,
		readonly status: number
	) {
		super(message);
		this.name = 'ApiError';
	}
}

/** Calls the JSON API as the logged-in user. Every method throws an `ApiError` on failure. */
export interface ApiClient {
	get<T>(path: string): Promise<T>;
	post<T = void>(path: string, body?: unknown): Promise<T>;
	put<T = void>(path: string, body?: unknown): Promise<T>;
	patch<T = void>(path: string, body?: unknown): Promise<T>;
	delete<T = void>(path: string): Promise<T>;
}

async function failureMessage(response: Response): Promise<string> {
	const text = await response.text();
	try {
		const { message } = JSON.parse(text) as { message?: unknown };
		if (typeof message === 'string') return message;
	} catch {
		// Not from our own API, for example a proxy's error page.
	}
	return text || `${response.status} ${response.statusText}`.trim();
}

function createClient(resolve: (path: string) => string): ApiClient {
	async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
		const response = await kcFetch(resolve(path), {
			method,
			...(body === undefined
				? {}
				: { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
		});
		if (!response.ok) throw new ApiError(await failureMessage(response), response.status);
		// 204 has no body, and callers of those endpoints ask for no result.
		return (response.status === 204 ? undefined : await response.json()) as T;
	}
	return {
		get: (path) => request('GET', path),
		post: (path, body) => request('POST', path, body),
		put: (path, body) => request('PUT', path, body),
		patch: (path, body) => request('PATCH', path, body),
		delete: (path) => request('DELETE', path)
	};
}

export const api = createClient((path) => path);

/** A client whose requests all concern one event. */
export function eventApi(eventId: number): ApiClient {
	return createClient((path) => eventApiUrl(path, eventId));
}
