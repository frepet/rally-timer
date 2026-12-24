export const ADMIN_ROLE = 'admin';

type Roles = { roles?: string[] };
/** The part of a login token that tells what the user may do. */
export type TokenRoles = {
	/** For every app of the login server. */
	realm_access?: Roles;
	/** For one app each. */
	resource_access?: Record<string, Roles>;
};

/** An admin of this app, or of everything on the login server. */
export function hasAdminRole(token: TokenRoles, clientId: string): boolean {
	return [token.resource_access?.[clientId], token.realm_access].some((access) =>
		access?.roles?.includes(ADMIN_ROLE)
	);
}
