<script lang="ts">
	import { Button } from 'flowbite-svelte';
	import { PlayOutline, StopOutline } from 'flowbite-svelte-icons';

	import { runCountdown } from '$lib/audio/startCountdown';
	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import ResetButton from '$lib/components/ResetButton.svelte';
	import ActiveDriversModal from '$lib/features/drivers/ActiveDriversModal.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import type { RelayAdmin } from './relayAdmin.svelte';

	let { relay, started, ended }: { relay: RelayAdmin; started: boolean; ended: boolean } = $props();

	let openModal = $state<'drivers' | 'end' | 'reset' | null>(null);
	const closeModal = (): void => {
		openModal = null;
	};
	const change = new UserAction();
	let secondsLeft = $state<number | null>(null);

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

	function start(): void {
		change.run(async () => {
			await runCountdown((left) => (secondsLeft = left));
			await relay.start();
		});
	}

	async function confirmed(work: () => Promise<void>): Promise<void> {
		await change.run(work);
		closeModal();
	}
</script>

<div class="panel-actions">
	<Button color="alternative" onclick={() => (openModal = 'drivers')}>
		{t.activeDriversButton}
	</Button>
	{#if !started}
		<Button
			onclick={start}
			disabled={change.running || relay.startBlocker !== null}
			title={blockerText}
		>
			<PlayOutline size="sm" class="mr-1" />
			{secondsLeft ?? (change.running ? t.relayStarting : t.relayStart)}
		</Button>
		{#if blockerText}<span class="hint text-xs">{blockerText}</span>{/if}
	{:else if ended}
		<Button onclick={() => change.run(() => relay.resume())} disabled={change.running}>
			<PlayOutline size="sm" class="mr-1" />
			{t.relayResume}
		</Button>
	{:else}
		<Button color="red" onclick={() => (openModal = 'end')} disabled={change.running}>
			<StopOutline size="sm" class="mr-1" />
			{t.relayEnd}
		</Button>
	{/if}
	{#if started}
		<ResetButton class="ml-auto" onclick={() => (openModal = 'reset')}>{t.relayReset}</ResetButton>
	{/if}
</div>

<ActiveDriversModal
	bind:open={() => openModal === 'drivers', closeModal}
	drivers={relay.drivers}
	onchanged={relay.refresh}
/>
<ConfirmModal
	bind:open={() => openModal === 'end', closeModal}
	title={t.relayEndTitle}
	description={t.relayEndDescription}
	confirmLabel={t.relayEnd}
	busy={change.running}
	onconfirm={() => confirmed(() => relay.end())}
/>
<ConfirmModal
	bind:open={() => openModal === 'reset', closeModal}
	title={t.relayResetTitle}
	description={t.relayResetDescription}
	confirmLabel={t.relayReset}
	busy={change.running}
	onconfirm={() => confirmed(() => relay.resetStart())}
/>
