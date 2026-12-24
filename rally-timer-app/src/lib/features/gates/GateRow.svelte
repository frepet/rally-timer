<script lang="ts">
	import EventTypeChip from '$lib/components/EventTypeChip.svelte';
	import type { Gate } from '$lib/contracts/gates';
	import { isGateOnline } from '$lib/domain/gates/gateStatus';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { timeAgo } from '$lib/ui/timeAgo';

	import GateIdentity from './GateIdentity.svelte';
	import GateMenu from './GateMenu.svelte';

	let {
		gate,
		passing,
		onchanged
	}: { gate: Gate; passing: boolean; onchanged: () => Promise<unknown> } = $props();
</script>

<tr class={passing ? 'animate-pulse [&>td]:bg-green-100 dark:[&>td]:bg-green-900' : ''}>
	<td>
		{#if gate.status === 'rejected'}
			<span class="chip chip--danger">{t.gateRejected}</span>
		{:else if isGateOnline(gate)}
			<span class="chip chip--ok">{t.gateOnline}</span>
		{:else}
			<span class="chip">{t.gateOffline}</span>
		{/if}
	</td>
	<td><GateIdentity {gate} /></td>
	<td>
		{#if gate.assigned_event_id === null}
			<span class="chip chip--warn">{t.unassigned}</span>
		{:else}
			<a href="/events/{gate.assigned_event_id}/manage" class="font-medium hover:underline">
				{gate.assigned_event_name}
			</a>
			<div class="mt-1 flex flex-wrap gap-1">
				{#if gate.assigned_event_type}<EventTypeChip type={gate.assigned_event_type} />{/if}
				{#if gate.stage_name}<span class="chip">{gate.stage_name}</span>{/if}
			</div>
		{/if}
	</td>
	<td>{timeAgo(gate.last_seen)}</td>
	{#if auth.isAdmin}<td class="text-right"><GateMenu {gate} {onchanged} /></td>{/if}
</tr>
