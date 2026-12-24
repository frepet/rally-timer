<script lang="ts">
	import { Button } from 'flowbite-svelte';

	import CountdownButton from '$lib/components/CountdownButton.svelte';
	import type { HeatSummary } from '$lib/contracts/rallycross';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import HeatStatusBadge from './HeatStatusBadge.svelte';
	import ManualOrderModal from './ManualOrderModal.svelte';
	import type { RallycrossAdmin } from './rallycrossAdmin.svelte';

	/** The heat that is next to start. */
	let {
		rallycross,
		heat,
		gateConnected,
		onstarting
	}: {
		rallycross: RallycrossAdmin;
		heat: HeatSummary;
		gateConnected: boolean;
		/** Runs on the click itself, before the countdown. */
		onstarting: () => void;
	} = $props();

	let manualOrderOpen = $state(false);
	const starting = new UserAction();

	// The heat of the click, also if the page has moved on when the countdown ends.
	const startHeat = $derived.by(() => {
		const { id } = heat;
		return () => rallycross.startHeat(id);
	});
</script>

<section class="panel panel-body">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex items-center gap-2">
			<h3 class="font-semibold">{t.rxHeatLabel(heat.number)}</h3>
			<HeatStatusBadge {heat} />
		</div>
		<div class="flex items-center gap-2">
			<Button
				color="alternative"
				size="sm"
				onclick={() => (manualOrderOpen = true)}
				disabled={starting.running}
			>
				{t.rxManualOrder}
			</Button>
			<CountdownButton
				size="sm"
				action={starting}
				label={t.rxStartHeat}
				onclick={onstarting}
				onstart={startHeat}
				failedText={t.rxStartFailed}
				disabled={!gateConnected}
			/>
		</div>
	</div>
	{#if !gateConnected}
		<p class="warning-text mt-2">{t.rxAssignGateBeforeStart}</p>
	{/if}
</section>

<ManualOrderModal
	bind:open={manualOrderOpen}
	drivers={heat.drivers}
	onsave={(driverIds) => rallycross.closeHeatByHand(heat.id, driverIds)}
/>
