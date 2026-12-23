<script lang="ts">
	import { Input } from 'flowbite-svelte';
	import { TrashBinOutline } from 'flowbite-svelte-icons';

	import type { RelayTeam } from '$lib/contracts/relay';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import type { RelayAdmin } from './relayAdmin.svelte';
	import RelayTeamSelect from './RelayTeamSelect.svelte';

	/** One team: its name, colour and drivers. */
	let {
		relay,
		team,
		otherTeams,
		deletable
	}: {
		relay: RelayAdmin;
		team: RelayTeam;
		otherTeams: RelayTeam[];
		deletable: boolean;
	} = $props();

	let name = $derived(team.name);
	let color = $derived(team.color);
	const change = new UserAction();

	async function saveName(): Promise<void> {
		const wanted = name.trim();
		const saved =
			wanted !== '' &&
			wanted !== team.name &&
			(await change.run(() => relay.updateTeam(team.id, { name: wanted }), t.saveFailed));
		if (!saved) name = team.name;
	}

	async function saveColor(): Promise<void> {
		const wanted = color;
		if (!(await change.run(() => relay.updateTeam(team.id, { color: wanted }), t.saveFailed)))
			color = team.color;
	}

	function deleteTeam(): void {
		if (confirm(t.relayDeleteTeamConfirm(team.name))) change.run(() => relay.deleteTeam(team.id));
	}
</script>

<div class="rounded border border-surface-200 p-3 dark:border-white/10">
	<div class="mb-2 flex items-center gap-2">
		<input
			type="color"
			class="h-9 w-10 shrink-0 cursor-pointer rounded border border-surface-200 bg-transparent dark:border-white/10"
			bind:value={color}
			aria-label={t.relayTeamColor}
			disabled={change.running}
			onchange={saveColor}
		/>
		<div class="min-w-0 flex-1">
			<Input
				size="sm"
				bind:value={name}
				aria-label={t.relayTeamName}
				disabled={change.running}
				onchange={saveName}
			/>
		</div>
		<button
			type="button"
			class="rounded p-1 text-surface-400 hover:bg-surface-100 hover:text-red-500 disabled:opacity-30 dark:hover:bg-white/10 dark:hover:text-red-400"
			title={t.relayDeleteTeam}
			aria-label={t.relayDeleteTeam}
			disabled={change.running || !deletable}
			onclick={deleteTeam}
		>
			<TrashBinOutline size="sm" />
		</button>
	</div>
	<ul class="space-y-1">
		{#each team.members as member (member.driver_id)}
			<li class="flex items-center justify-between gap-2">
				<span class="text-sm">{member.driver_name}</span>
				<RelayTeamSelect
					teams={otherTeams}
					label={t.relayMoveTo}
					removable
					onpick={(teamId) => relay.placeDriver(member.driver_id, teamId)}
				/>
			</li>
		{:else}
			<li class="hint">{t.relayNoMembers}</li>
		{/each}
	</ul>
</div>
