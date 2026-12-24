<script lang="ts">
	import { Badge } from 'flowbite-svelte';

	import type { Heat } from '$lib/contracts/rallycross';
	import { heatStatus } from '$lib/domain/rallycross/heatStatus';
	import { t } from '$lib/stores/locale.svelte';

	let { heat }: { heat: Heat } = $props();
	const status = $derived(heatStatus(heat));
</script>

{#if status === 'closed'}
	<Badge color="gray">{t.rxStatusDone}</Badge>
{:else if status === 'running'}
	<Badge color="green">{t.rxStatusInProgress}</Badge>
{:else}
	<Badge color="yellow">{t.rxStatusNotStarted}</Badge>
{/if}
