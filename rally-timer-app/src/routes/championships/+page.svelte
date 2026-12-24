<script lang="ts">
	import { page } from '$app/state';
	import { Button } from 'flowbite-svelte';

	import ClassTabs from '$lib/components/ClassTabs.svelte';
	import NameModal from '$lib/components/NameModal.svelte';
	import { championshipRounds } from '$lib/domain/championships/championshipEvents';
	import { groupStandingsByClass } from '$lib/domain/championships/standings';
	import { ChampionshipAdmin } from '$lib/features/championships/championshipAdmin.svelte';
	import ChampionshipEventList from '$lib/features/championships/ChampionshipEventList.svelte';
	import ChampionshipToolbar from '$lib/features/championships/ChampionshipToolbar.svelte';
	import StandingsTable from '$lib/features/championships/StandingsTable.svelte';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	const admin = new ChampionshipAdmin();
	const loading = new UserAction();
	let creating = $state(false);

	const selected = $derived(admin.selected);
	const groups = $derived(groupStandingsByClass(admin.standings ?? []));
	const rounds = $derived(championshipRounds(admin.events));

	$effect(() => {
		const requestedId = page.url.searchParams.get('id');
		loading.run(() => admin.load(requestedId));
	});
</script>

<div class="page">
	<h1 class="page-title">{t.navChampionships}</h1>
	{#if selected}
		<ChampionshipToolbar {admin} {selected} oncreate={() => (creating = true)} />
		<ChampionshipEventList
			events={admin.events}
			onremove={(eventId) => admin.removeEvent(selected.id, eventId)}
		/>
		{#if groups.length}
			<ClassTabs {groups}>
				{#snippet children({ standings })}
					<StandingsTable {standings} {rounds} />
				{/snippet}
			</ClassTabs>
		{:else if admin.standings}
			<section class="panel p-6 text-center">
				<p class="hint">{t.noResultsSubmitRally}</p>
				{#if auth.isAdmin}
					<a href="/events" class="link mt-2 block text-sm">{t.goToManage}</a>
				{/if}
			</section>
		{:else}
			<p class="hint">{admin.loadFailed ? t.standingsLoadFailed : t.loadingStandings}</p>
		{/if}
	{:else if admin.all}
		<section class="panel p-8 text-center">
			<p class="hint">{t.noChampionshipsYet}</p>
			{#if auth.isAdmin}
				<Button class="mt-4" onclick={() => (creating = true)}>{t.createFirstChampionship}</Button>
			{/if}
		</section>
	{/if}
</div>

<NameModal
	bind:open={creating}
	title={t.newChampionship}
	label={t.championshipName}
	saveLabel={t.create}
	savingLabel={t.creating}
	onsave={(name) => admin.create(name)}
/>
