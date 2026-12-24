<script lang="ts">
	import { Button, Select } from 'flowbite-svelte';
	import {
		PenOutline,
		PlusOutline,
		StarOutline,
		StarSolid,
		TrashBinOutline
	} from 'flowbite-svelte-icons';

	import NameModal from '$lib/components/NameModal.svelte';
	import type { Championship } from '$lib/contracts/championships';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import type { ChampionshipAdmin } from './championshipAdmin.svelte';

	/** Chooses a championship, and for admins changes the chosen one. */
	let {
		admin,
		selected,
		oncreate
	}: { admin: ChampionshipAdmin; selected: Championship; oncreate: () => void } = $props();

	let renaming = $state(false);
	const change = new UserAction();
	const starLabel = $derived(selected.is_default ? t.unstarChampionship : t.starChampionship);

	/** Has an action of its own, as another one can be chosen before the first has loaded. */
	function select(id: string): void {
		new UserAction().run(() => admin.select(id));
	}

	function remove(): void {
		if (!confirm(t.deleteChampionshipConfirm(selected.name))) return;
		change.run(() => admin.delete(selected.id));
	}
</script>

<div class="flex flex-wrap items-center gap-2">
	<Select
		class="w-64"
		placeholder=""
		aria-label={t.navChampionships}
		value={selected.id}
		onchange={(e) => select(e.currentTarget.value)}
	>
		{#each admin.all as { id, name } (id)}
			<option value={id}>{name}</option>
		{/each}
	</Select>
	{#if auth.isAdmin}
		<button
			type="button"
			class="icon-btn"
			title={t.renameChampionshipTitle}
			aria-label={t.renameChampionshipTitle}
			onclick={() => (renaming = true)}
		>
			<PenOutline size="sm" />
		</button>
		<button
			type="button"
			class="icon-btn"
			title={starLabel}
			aria-label={starLabel}
			disabled={change.running}
			onclick={() => change.run(() => admin.setDefault(selected.id, !selected.is_default))}
		>
			{#if selected.is_default}
				<StarSolid size="sm" class="text-yellow-400" />
			{:else}
				<StarOutline size="sm" />
			{/if}
		</button>
		<button
			type="button"
			class="icon-btn"
			title={t.deleteChampionshipTitle}
			aria-label={t.deleteChampionshipTitle}
			disabled={change.running}
			onclick={remove}
		>
			<TrashBinOutline size="sm" class="text-red-500" />
		</button>
		<Button size="sm" class="whitespace-nowrap" onclick={oncreate}>
			<PlusOutline size="sm" class="mr-1" />
			{t.newChampionship}
		</Button>
		<NameModal
			bind:open={renaming}
			title={t.renameChampionshipTitle}
			label={t.championshipName}
			name={selected.name}
			saveLabel={t.save}
			savingLabel={t.saving}
			onsave={(name) => admin.rename(selected.id, name)}
		/>
	{/if}
</div>
