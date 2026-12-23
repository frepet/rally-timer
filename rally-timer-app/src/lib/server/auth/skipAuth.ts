import { env } from '$env/dynamic/private';

/**
 * SKIP_AUTH is an escape hatch for development and e2e tests only. It is never
 * honoured in a production build, even if the variable leaks into the environment.
 */
export function isAuthSkipped(): boolean {
	return env.SKIP_AUTH === 'true' && env.NODE_ENV !== 'production';
}
