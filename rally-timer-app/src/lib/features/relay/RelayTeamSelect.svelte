<script lang="ts">
	import { Select } from 'flowbite-svelte';

	import type { RelayTeam } from '$lib/contracts/relay';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	/** A menu that moves a driver to the picked team. */
	let {
		teams,
		label,
		removable = false,
		onpick
	}: {
		teams: RelayTeam[];
		/** Shown while nothing is picked. */
		label: string;
		/** Offers to take the driver out of their team. */
		removable?: boolean;
		/** Gets null when the driver is to be without a team. */
		onpick: (teamId: number | null) => Promise<unknown>;
	} = $props();

	const REMOVE = 'remove';
	let picked = $state<number | typeof REMOVE | ''>('');
	const moving = new UserAction();

	async function pick(): Promise<void> {
		if (picked === '') return;
		const teamId = picked === REMOVE ? null : picked;
		await moving.run(() => onpick(teamId));
		picked = '';
	}
</script>

<div class="w-44">
	<Select
		placeholder=""
		size="sm"
		aria-label={label}
		bind:value={picked}
		onchange={pick}
		disabled={moving.running || (teams.length === 0 && !removable)}
	>
		<option value="">{label}</option>
		{#each teams as team (team.id)}
			<option value={team.id}>{team.name}</option>
		{/each}
		{#if removable}<option value={REMOVE}>{t.relayRemoveMember}</option>{/if}
	</Select>
</div>
