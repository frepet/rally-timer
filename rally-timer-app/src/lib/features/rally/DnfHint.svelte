<script lang="ts">
	import { Tooltip } from 'flowbite-svelte';
	import type { Snippet } from 'svelte';

	import { SECOND_MS } from '$lib/domain/common/duration';
	import { DNF_PENALTY_MS } from '$lib/domain/rally/dnfPenalties';
	import { t } from '$lib/stores/locale.svelte';

	/** Something about a DNF, that explains when pointed at where its time comes from. */
	let { class: extraClass = '', children }: { class?: string; children: Snippet } = $props();
</script>

<!-- The tooltip attaches to its previous sibling, which also works for rows
     rendered after live refreshes. -->
<button type="button" class="cursor-help {extraClass}">{@render children()}</button>
<Tooltip placement="top" class="w-max max-w-64 text-xs font-normal normal-case">
	{t.dnfTimeHint(DNF_PENALTY_MS / SECOND_MS)}
</Tooltip>
