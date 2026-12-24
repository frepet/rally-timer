<script lang="ts">
	import type { Gate } from '$lib/contracts/gates';
	import { formatClock } from '$lib/domain/common/dateTime';
	import { type RssiLevel, rssiLevel } from '$lib/domain/common/rssi';
	import { gateLabel } from '$lib/domain/gates/gateStatus';
	import { t } from '$lib/stores/locale.svelte';

	import { type LoggedPass, PassMonitor } from './passMonitor.svelte';

	/** A running log of every pass, to test gates and tags. */
	let {
		passes,
		gates,
		driverNames
	}: {
		passes: LoggedPass[];
		gates: Gate[];
		/** Driver names by tag. */
		driverNames: ReadonlyMap<string, string>;
	} = $props();

	const RSSI_CHIP: Record<RssiLevel, string> = {
		good: 'chip--ok',
		fair: 'chip--warn',
		poor: 'chip--danger'
	};

	let log = $state<HTMLDivElement>();
	$effect(() => {
		if (passes.length) log?.scrollTo({ top: log.scrollHeight });
	});

	function labelOf(gateId: string): string {
		return gateLabel(gates.find(({ id }) => id === gateId) ?? { id: gateId, name: null });
	}
</script>

<section class="panel panel-body">
	<div class="mb-2 flex items-center justify-between">
		<h2 class="panel-title">{t.livePassageConsole}</h2>
		<p class="hint">{passes.length} / {PassMonitor.MAX_PASSES}</p>
	</div>
	<p class="hint mb-3">{t.passageConsoleDescription}</p>
	<!-- Dark in both colour schemes, like a terminal. -->
	<div
		bind:this={log}
		class="h-96 overflow-y-auto rounded-lg dark bg-surface-900 p-3 font-mono text-xs text-surface-100 ring-1 ring-black/10 dark:ring-white/10"
	>
		{#each passes as pass (pass.id)}
			{@const driverName = driverNames.get(pass.tag)}
			<div class="flex items-center gap-2 py-0.5">
				<span class="text-surface-400">{formatClock(pass.timestamp_ms)}</span>
				<span class="text-blue-300">{labelOf(pass.gate_id)}</span>
				<span>
					<span class="text-surface-400">{t.tagPrefix}</span><span class="text-yellow-200"
						>{pass.tag}</span
					>
				</span>
				{#if driverName}<span class="text-green-300">{driverName}</span>{/if}
				<span class="chip ml-auto {pass.rssi === null ? '' : RSSI_CHIP[rssiLevel(pass.rssi)]}">
					{pass.rssi === null ? t.noRssi : `${pass.rssi} dBm`}
				</span>
			</div>
		{:else}
			<div class="opacity-50">{t.waitingForPassages}</div>
		{/each}
	</div>
</section>
