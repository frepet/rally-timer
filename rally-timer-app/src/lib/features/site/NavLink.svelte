<script lang="ts">
	import { page } from '$app/state';

	import { isActiveLink, type NavLinkItem } from './navLinks';

	/** A link in the header or the mobile menu, marked when its page is open. */
	let { link }: { link: NavLinkItem } = $props();
</script>

<a href={link.href} aria-current={isActiveLink(link, page.url.pathname) ? 'page' : undefined}>
	{link.label}
</a>

<style>
	a {
		border-radius: 0.5rem;
		padding: 0.4rem 0.75rem;
		font-size: 0.875rem;
		font-weight: 500;
		color: var(--color-surface-600);
		transition:
			color 120ms,
			background-color 120ms;
	}
	a:hover {
		color: var(--color-surface-900);
		background-color: var(--color-surface-100);
	}
	a[aria-current='page'] {
		color: var(--color-primary-700);
		background-color: color-mix(in srgb, var(--color-primary-500) 12%, transparent);
	}
	:global(.dark) a {
		color: var(--color-surface-300);
	}
	:global(.dark) a:hover {
		color: #fff;
		background-color: rgb(255 255 255 / 0.08);
	}
	:global(.dark) a[aria-current='page'] {
		color: var(--color-primary-500);
		background-color: color-mix(in srgb, var(--color-primary-500) 14%, transparent);
	}
</style>
