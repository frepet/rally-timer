<script lang="ts">
	import { Button } from 'flowbite-svelte';
	import { PlayOutline, StopOutline } from 'flowbite-svelte-icons';

	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import CountdownButton from '$lib/components/CountdownButton.svelte';
	import ResetButton from '$lib/components/ResetButton.svelte';
	import ActiveDriversModal from '$lib/features/drivers/ActiveDriversModal.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { OpenModal } from '$lib/ui/openModal.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import type { RelayAdmin } from './relayAdmin.svelte';

	/** Starts, ends, resumes and resets the race, and tells what is missing before it can start. */
	let { relay, started, ended }: { relay: RelayAdmin; started: boolean; ended: boolean } = $props();

	const modal = new OpenModal<'drivers' | 'end' | 'reset'>();
	const change = new UserAction();

	const blockerText = $derived.by(() => {
		switch (relay.startBlocker) {
			case 'no_gate':
				return t.relayStartNeedsGate;
			case 'no_teams':
				return t.relayStartNeedsTeams;
			case 'empty_team':
				return t.relayStartEmptyTeam;
			default:
				return '';
		}
	});

	async function confirmed(work: () => Promise<void>): Promise<void> {
		if (await change.run(work)) modal.close();
	}
</script>

<div class="panel-actions">
	<Button color="alternative" onclick={() => (modal.name = 'drivers')}>
		{t.activeDriversButton}
	</Button>
	{#if !started}
		<CountdownButton
			action={change}
			label={t.relayStart}
			onstart={() => relay.start()}
			disabled={relay.startBlocker !== null}
			title={blockerText}
		/>
		{#if blockerText}<span class="hint text-xs">{blockerText}</span>{/if}
	{:else if ended}
		<Button onclick={() => change.run(() => relay.resume())} disabled={change.running}>
			<PlayOutline size="sm" class="mr-1" />
			{t.relayResume}
		</Button>
	{:else}
		<Button color="red" onclick={() => (modal.name = 'end')} disabled={change.running}>
			<StopOutline size="sm" class="mr-1" />
			{t.relayEnd}
		</Button>
	{/if}
	{#if started}
		<ResetButton class="ml-auto" onclick={() => (modal.name = 'reset')}>{t.relayReset}</ResetButton>
	{/if}
</div>

<ActiveDriversModal
	bind:open={() => modal.name === 'drivers', modal.setOpen}
	drivers={relay.drivers}
	onchanged={relay.refresh}
/>
<ConfirmModal
	bind:open={() => modal.name === 'end', modal.setOpen}
	title={t.relayEndTitle}
	description={t.relayEndDescription}
	confirmLabel={t.relayEnd}
	busy={change.running}
	onconfirm={() => confirmed(() => relay.end())}
/>
<ConfirmModal
	bind:open={() => modal.name === 'reset', modal.setOpen}
	title={t.relayResetTitle}
	description={t.relayResetDescription}
	confirmLabel={t.relayReset}
	busy={change.running}
	onconfirm={() => confirmed(() => relay.resetStart())}
/>
