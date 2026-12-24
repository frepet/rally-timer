<script lang="ts">
	import { startLiveRefresh } from '$lib/api/liveRefresh';
	import { buildRxDisplay } from '$lib/domain/rallycross/liveDisplay';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import ActiveHeatPanel from './ActiveHeatPanel.svelte';
	import CreateHeatPanel from './CreateHeatPanel.svelte';
	import { FinishAnnouncer } from './finishAnnouncer.svelte';
	import HeatList from './HeatList.svelte';
	import PendingHeatPanel from './PendingHeatPanel.svelte';
	import { RallycrossAdmin } from './rallycrossAdmin.svelte';
	import RallycrossConfigPanel from './RallycrossConfigPanel.svelte';
	import RallycrossLeaderboard from './RallycrossLeaderboard.svelte';

	/** Remounted when the event changes, so `eventId` is fixed here. */
	let {
		eventId,
		eventName,
		onsubmitted
	}: { eventId: number; eventName: string; onsubmitted: () => void } = $props();

	// svelte-ignore state_referenced_locally
	const rallycross = new RallycrossAdmin(eventId);
	const loading = new UserAction();
	const announcer = new FinishAnnouncer();
	const display = $derived(buildRxDisplay(rallycross.leaderboard));

	$effect(() => {
		loading.run(() => Promise.all([rallycross.loadGates(), rallycross.drivers.load()]));
		return startLiveRefresh(rallycross.refresh, eventId);
	});

	$effect(() => {
		if (rallycross.latestHeat) announcer.announce(rallycross.latestHeat);
	});
</script>

{#if rallycross.state}
	{@const { active_heat: activeHeat, heats } = rallycross.state}
	<div class="page">
		<RallycrossConfigPanel {rallycross} config={rallycross.state} {eventName} {onsubmitted} />
		{#if activeHeat}
			<ActiveHeatPanel {rallycross} heat={activeHeat} {announcer} />
		{:else if rallycross.pendingHeat}
			<PendingHeatPanel
				{rallycross}
				heat={rallycross.pendingHeat}
				gateConnected={rallycross.state.gate_id !== null}
				onstarting={() => announcer.enable()}
			/>
		{:else}
			<CreateHeatPanel {rallycross} maxDrivers={rallycross.state.max_per_heat} />
		{/if}
		{#if heats.length}<HeatList {rallycross} {heats} />{/if}
		{#if display.heats.length}<RallycrossLeaderboard {display} />{/if}
	</div>
{/if}
