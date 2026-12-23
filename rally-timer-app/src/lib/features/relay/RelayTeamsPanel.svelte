<script lang="ts">
	import { Button } from 'flowbite-svelte';

	import type { RelayTeam } from '$lib/contracts/relay';
	import { pickTeamColor } from '$lib/domain/relay/teamColors';
	import { uniqueTeamName } from '$lib/domain/relay/teamNames';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import type { RelayAdmin } from './relayAdmin.svelte';
	import RelayTeamCard from './RelayTeamCard.svelte';
	import RelayTeamSelect from './RelayTeamSelect.svelte';

	/** Who drives for which team. */
	let { relay, teams, started }: { relay: RelayAdmin; teams: RelayTeam[]; started: boolean } =
		$props();

	const adding = new UserAction();

	function addTeam(): void {
		const color = pickTeamColor(teams.map((team) => team.color));
		const name = uniqueTeamName(
			t.relayColors[color.key],
			teams.map((team) => team.name)
		);
		adding.run(() => relay.addTeam(name, color.hex));
	}
</script>

<section class="panel panel-body">
	<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
		<h2 class="panel-title">{t.relayTeamsHeading}</h2>
		<Button size="sm" color="alternative" onclick={addTeam} disabled={adding.running}>
			{t.relayAddTeam}
		</Button>
	</div>
	{#if started}<p class="hint mb-3 text-xs">{t.relayRosterHint}</p>{/if}

	{#if relay.unassigned.length}
		<div class="mb-4 rounded border border-amber-300 p-3 dark:border-amber-700">
			<p class="mb-2 text-sm text-amber-700 dark:text-amber-300">
				{t.relayUnassignedWarning(relay.unassigned.length)}
			</p>
			<ul class="grid gap-2 sm:grid-cols-2">
				{#each relay.unassigned as driver (driver.id)}
					<li class="flex items-center justify-between gap-2">
						<span class="text-sm font-medium">{driver.name}</span>
						<RelayTeamSelect
							{teams}
							label={t.relayAddToTeam}
							onpick={(teamId) => relay.placeDriver(driver.id, teamId)}
						/>
					</li>
				{/each}
			</ul>
		</div>
	{/if}

	<div class="grid gap-4 md:grid-cols-2">
		{#each teams as team (team.id)}
			<RelayTeamCard
				{relay}
				{team}
				otherTeams={teams.filter((other) => other.id !== team.id)}
				deletable={!started || team.members.length === 0}
			/>
		{:else}
			<p class="hint">{t.relayNoTeams}</p>
		{/each}
	</div>
</section>
