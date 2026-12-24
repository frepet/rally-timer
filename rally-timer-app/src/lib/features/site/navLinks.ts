import { t } from '$lib/stores/locale.svelte';

export type NavLinkItem = {
	href: string;
	label: string;
	/** Whether pages below it leave the link inactive. */
	exact?: boolean;
};

export function publicLinks(): NavLinkItem[] {
	return [
		{ href: '/', label: t.navResults, exact: true },
		{ href: '/events', label: t.navEvents },
		{ href: '/championships', label: t.navChampionships },
		{ href: '/drivers', label: t.navDrivers },
		{ href: '/rules', label: t.navRules },
		{ href: '/about', label: t.navAbout }
	];
}

export function adminLinks(): NavLinkItem[] {
	return [
		{ href: '/classes', label: t.navClasses },
		{ href: '/gates', label: t.navGates }
	];
}

export function isActiveLink({ href, exact }: NavLinkItem, pathname: string): boolean {
	return pathname === href || (!exact && pathname.startsWith(`${href}/`));
}
