<script lang="ts">
	import type { Gate } from '$lib/contracts/gates';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';

	import GateRow from './GateRow.svelte';

	let {
		gates,
		passingIds,
		onchanged
	}: {
		/** Null until loaded. */
		gates: Gate[] | null;
		/** The gates that a car is passing right now. */
		passingIds: ReadonlySet<string>;
		onchanged: () => Promise<unknown>;
	} = $props();
</script>

<section class="panel panel-body">
	<div class="mb-4 flex items-center justify-between gap-2">
		<h2 class="panel-title">{t.registeredGates}</h2>
		<p class="hint">{t.autoUpdates}</p>
	</div>
	{#if gates?.length}
		<div class="overflow-x-auto">
			<table class="data-table">
				<thead>
					<tr>
						<th>{t.statusHeader}</th>
						<th>{t.nameIdHeader}</th>
						<th>{t.assignedStageHeader}</th>
						<th>{t.lastSeenHeader}</th>
						{#if auth.isAdmin}<th class="text-right">{t.actions}</th>{/if}
					</tr>
				</thead>
				<tbody>
					{#each gates as gate (gate.id)}
						<GateRow {gate} passing={passingIds.has(gate.id)} {onchanged} />
					{/each}
				</tbody>
			</table>
		</div>
	{:else if gates}
		<p class="opacity-70">{t.noGatesRegistered}</p>
	{/if}
</section>
