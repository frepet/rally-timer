<script lang="ts">
	import { invalidateAll } from '$app/navigation';

	import { api } from '$lib/api/apiClient';
	import EditableName from '$lib/components/EditableName.svelte';
	import SubmittedResults from '$lib/features/events/SubmittedResults.svelte';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { eventTypeChipClass, eventTypeLabel } from '$lib/ui/eventType';
	import { localDate } from '$lib/ui/localDate';

	import type { PageData } from './$types';

	/** An event as it was when it was submitted to a championship. */
	let { data }: { data: PageData } = $props();

	async function rename(name: string): Promise<void> {
		await api.patch(`/api/submitted-rally/${data.id}`, { name });
		await invalidateAll();
	}
</script>

<div class="page">
	<section class="panel panel-body space-y-3">
		<EditableName
			name={data.name}
			inputLabel={t.eventName}
			editLabel={t.eventRename}
			editable={auth.isAdmin}
			onsave={rename}
		>
			<h1 class="page-title break-words">{data.name}</h1>
		</EditableName>
		<div class="hint flex flex-wrap items-center gap-2">
			<span class="num">{localDate(data.submitted_at)}</span>
			<span class="chip {eventTypeChipClass(data.event_type)}">
				{eventTypeLabel(data.event_type)}
			</span>
			{#each data.championships as { id, name } (id)}
				<a href="/championships?id={id}" class="chip chip--primary hover:brightness-95">{name}</a>
			{/each}
		</div>
	</section>
	<SubmittedResults submission={data} />
</div>
