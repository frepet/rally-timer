<script lang="ts">
	import { env } from '$env/dynamic/public';
	import type { Snippet } from 'svelte';

	/** Shows which build is running, below any other content. */
	let { children }: { children?: Snippet } = $props();

	const SHORT_SHA_LENGTH = 7;
	const build = env.PUBLIC_BUILD_SHA ?? 'dev';
	/** A release is known by its tag, any other build by its commit. */
	const buildLabel = build.startsWith('v') ? build : build.slice(0, SHORT_SHA_LENGTH);
</script>

<footer
	class="mt-10 border-t border-surface-200 py-5 text-center text-xs text-surface-400 dark:border-white/8 dark:text-surface-500"
>
	{@render children?.()}
	<span class="font-mono">{buildLabel}</span>
</footer>
