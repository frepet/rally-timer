<script lang="ts">
	import { startLiveRefresh } from '$lib/api/liveRefresh';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import { RelayAdmin } from './relayAdmin.svelte';
	import RelayConfigPanel from './RelayConfigPanel.svelte';
	import RelayResults from './RelayResults.svelte';
	import RelayTeamsPanel from './RelayTeamsPanel.svelte';

	/** Remounted when the event changes, so `eventId` is fixed here. */
	let { eventId }: { eventId: number } = $props();

	// svelte-ignore state_referenced_locally
	const relay = new RelayAdmin(eventId);
	const loading = new UserAction();

	$effect(() => {
		loading.run(() => Promise.all([relay.loadGates(), relay.drivers.load()]));
		return startLiveRefresh(relay.refresh, eventId);
	});
</script>

{#if relay.state}
	{@const { teams, race, required_laps, started_at } = relay.state}
	<div class="page">
		<RelayConfigPanel {relay} config={relay.state} />
		<RelayTeamsPanel {relay} {teams} started={started_at !== null} />
		{#if teams.length}<RelayResults {race} requiredLaps={required_laps} />{/if}
	</div>
{/if}
