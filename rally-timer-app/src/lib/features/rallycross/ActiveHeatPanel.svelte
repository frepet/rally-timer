<script lang="ts">
	import { Button, Toggle } from 'flowbite-svelte';
	import { StopOutline } from 'flowbite-svelte-icons';

	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import type { Heat } from '$lib/contracts/rallycross';
	import { formatMs, NO_VALUE } from '$lib/domain/common/duration';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import type { FinishAnnouncer } from './finishAnnouncer.svelte';
	import HeatDriverCell from './HeatDriverCell.svelte';
	import HeatStatusBadge from './HeatStatusBadge.svelte';
	import type { RallycrossAdmin } from './rallycrossAdmin.svelte';

	/** The heat being driven: who is where, and a button to close it. */
	let {
		rallycross,
		heat,
		announcer
	}: { rallycross: RallycrossAdmin; heat: Heat; announcer: FinishAnnouncer } = $props();

	const results = $derived(rallycross.activeResults);

	function toggleAnnouncements(): void {
		if (announcer.enabled) announcer.disable();
		else announcer.enable({ id: heat.id, results });
	}

	let closeModalOpen = $state(false);
	const closing = new UserAction();
	async function close(): Promise<void> {
		if (await closing.run(() => rallycross.closeHeat(heat.id), t.rxCloseFailed))
			closeModalOpen = false;
	}
</script>

<section class="panel panel-body">
	<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
		<div class="flex items-center gap-2">
			<h3 class="font-semibold">{t.rxHeatLabel(heat.number)}</h3>
			<HeatStatusBadge {heat} />
			<Toggle size="small" class="ml-2" checked={announcer.enabled} onchange={toggleAnnouncements}>
				{t.rxAnnounceFinishers}
			</Toggle>
		</div>
		<Button color="red" size="sm" onclick={() => (closeModalOpen = true)}>
			<StopOutline size="sm" class="mr-1" />
			{t.rxCloseHeat}
		</Button>
	</div>
	<p class="hint mb-3">{t.rxRequiredLaps(heat.required_laps)}</p>
	{#if results.length}
		<div class="overflow-x-auto">
			<table class="data-table">
				<thead>
					<tr>
						<th>#</th>
						<th>{t.driverHeader}</th>
						<th class="text-right">{t.lapsColumn}</th>
						<th class="text-right">{t.bestLapColumn}</th>
						<th class="text-right">{t.totalLabel}</th>
					</tr>
				</thead>
				<tbody>
					{#each results as result, i (result.driver_id)}
						<tr class={{ 'opacity-60': !result.finished }}>
							<td class="time">{result.finished ? i + 1 : NO_VALUE}</td>
							<HeatDriverCell driver={result} />
							<td class="time text-right">{result.lap_count}/{heat.required_laps}</td>
							<td class="time text-right">{formatMs(result.best_lap_ms)}</td>
							<td class="time text-right">{formatMs(result.total_ms)}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<p class="hint">{t.rxWaitingForDrivers}</p>
	{/if}
</section>

<ConfirmModal
	bind:open={closeModalOpen}
	title={t.rxCloseHeatTitle}
	description={t.rxCloseHeatDescription(heat.required_laps)}
	confirmLabel={t.rxCloseHeat}
	busyLabel={t.rxClosingHeat}
	busy={closing.running}
	onconfirm={close}
/>
