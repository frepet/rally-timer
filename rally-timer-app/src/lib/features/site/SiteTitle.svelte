<script lang="ts">
	import { invalidate } from '$app/navigation';

	import { api } from '$lib/api/apiClient';
	import EditableName from '$lib/components/EditableName.svelte';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';

	import { SITE_DATA } from './siteData';

	/** The name of the site, which admins can change. */
	let { title }: { title: string } = $props();

	async function rename(content: string): Promise<void> {
		await api.put('/api/page/title', { content });
		await invalidate(SITE_DATA);
	}
</script>

<EditableName
	name={title}
	inputLabel={t.editTitle}
	editLabel={t.editTitle}
	editable={auth.isAdmin}
	iconSize="sm"
	onsave={rename}
>
	<a
		href="/"
		class="site-title display text-3xl leading-none font-bold break-words text-surface-900 sm:text-4xl dark:text-white"
	>
		{title}
	</a>
</EditableName>
