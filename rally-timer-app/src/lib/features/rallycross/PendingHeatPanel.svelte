<script lang="ts">
	import { Button } from 'flowbite-svelte';
	import { PlayOutline } from 'flowbite-svelte-icons';

	import { runCountdown } from '$lib/audio/startCountdown';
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

	let secondsLeft = $state<number | null>(null);
	let manualOrderOpen = $state(false);
	const starting = new UserAction();

	function start(): void {
		onstarting();
		const heatId = heat.id;
		starting.run(async () => {
			await runCountdown((left) => (secondsLeft = left));
			await rallycross.startHeat(heatId);
		}, t.rxStartFailed);
	}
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
			<Button size="sm" onclick={start} disabled={starting.running || !gateConnected}>
				<PlayOutline size="sm" class="mr-1" />
				{secondsLeft ?? (starting.running ? t.rxStartingHeat : t.rxStartHeat)}
			</Button>
		</div>
	</div>
	{#if !gateConnected}
		<p class="mt-2 text-sm text-amber-700 dark:text-amber-300">{t.rxAssignGateBeforeStart}</p>
	{/if}
</section>

<ManualOrderModal
	bind:open={manualOrderOpen}
	drivers={heat.drivers}
	onsave={(driverIds) => rallycross.closeHeatByHand(heat.id, driverIds)}
/>
