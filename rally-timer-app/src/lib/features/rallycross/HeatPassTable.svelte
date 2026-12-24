<script lang="ts">
	import ClassChip from '$lib/components/ClassChip.svelte';
	import type { HeatPassLog } from '$lib/contracts/rallycross';
	import { formatMs } from '$lib/domain/common/duration';
	import type { PassStatus } from '$lib/domain/rallycross/countedPasses';
	import { t } from '$lib/stores/locale.svelte';
	import { preciseClock } from '$lib/ui/localDate';

	/** One driver's gate passes in a heat. */
	let { driver, startedAt }: { driver: HeatPassLog['drivers'][number]; startedAt: number } =
		$props();

	const STATUS_LABELS: Record<PassStatus, () => string> = {
		counted: () => t.rxPassCounted,
		cooldown: () => t.rxPassFiltered,
		'after-finish': () => t.rxPassAfterFinish
	};
</script>

<section class="panel panel-body">
	<div class="mb-3 flex items-baseline gap-3">
		<h2 class="font-semibold">{driver.driver_name}</h2>
		<ClassChip name={driver.class_name} />
		<span class="font-mono text-xs text-surface-400">{driver.tag}</span>
	</div>
	{#if driver.passes.length === 0}
		<p class="hint">{t.rxNoEvents}</p>
	{:else}
		<div class="overflow-x-auto">
			<table class="data-table">
				<thead>
					<tr>
						<th>#</th>
						<th>{t.rxPassTime}</th>
						<th class="text-right">{t.rxPassFromStart}</th>
						<th class="text-right">{t.rxPassDelta}</th>
						<th>{t.rxPassCounted}</th>
					</tr>
				</thead>
				<tbody>
					{#each driver.passes as { timestamp, status }, i (timestamp)}
						{@const previous = driver.passes.at(i - 1)}
						<tr class={{ 'opacity-60': status !== 'counted' }}>
							<td>{i + 1}</td>
							<td>{preciseClock(timestamp)}</td>
							<td class="text-right">{formatMs(timestamp - startedAt)}</td>
							<td class="text-right">
								{formatMs(i === 0 || !previous ? null : timestamp - previous.timestamp)}
							</td>
							<td>
								<span class="chip {status === 'counted' ? 'chip--ok' : 'chip--danger'}">
									{STATUS_LABELS[status]()}
								</span>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</section>
