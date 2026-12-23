<script lang="ts">
	import type { RelayRace } from '$lib/domain/relay/race';

	import RelayStandings from './RelayStandings.svelte';
	import RelayTeamStats from './RelayTeamStats.svelte';

	let { race, requiredLaps }: { race: RelayRace; requiredLaps: number } = $props();
</script>

<div class="space-y-6">
	<RelayStandings {race} {requiredLaps} />
	{#each race.standings as team (team.team_id)}
		<RelayTeamStats {team} />
	{/each}
</div>
