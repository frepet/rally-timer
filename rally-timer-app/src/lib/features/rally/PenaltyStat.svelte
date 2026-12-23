<script lang="ts">
	import Stat from '$lib/components/Stat.svelte';
	import { formatGap } from '$lib/domain/common/duration';
	import { t } from '$lib/stores/locale.svelte';

	/** A time penalty; nothing when there is none. */
	let { ms }: { ms: number } = $props();
</script>

{#if ms > 0}
	<Stat label={t.penaltyLabel} class="text-amber-700 dark:text-amber-400">{formatGap(ms)}</Stat>
{/if}
