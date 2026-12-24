<script lang="ts">
	import { Button, Input, Toggle } from 'flowbite-svelte';

	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import FinishChimeToggle from './FinishChimeToggle.svelte';
	import type { StageStart } from './stageStart.svelte';

	/** Sound settings for this device, and for admins the buttons that start and stop a class. */
	let { start }: { start: StageStart } = $props();

	const DEFAULT_GAP_SECONDS = 10;
	let gapSeconds = $state(DEFAULT_GAP_SECONDS);
	let wholeClass = $state(false);
	const change = new UserAction();
	const hasGate = $derived(start.gateIds.length > 0);
</script>

<section class="panel panel-body space-y-4">
	{#if !start.announcer.enabled}
		<Button size="sm" color="alternative" class="w-full" onclick={() => start.announcer.enable()}>
			{t.enableSoundButton}
		</Button>
	{/if}
	<FinishChimeToggle gateIds={start.gateIds} />
	{#if auth.isAdmin}
		<div class="flex items-center justify-between gap-3">
			<label for="gap" class="text-sm font-medium">{t.gapSecondsLabel}</label>
			<div class="w-24">
				<Input id="gap" type="number" min="1" size="sm" bind:value={gapSeconds} />
			</div>
		</div>
		<Toggle bind:checked={wholeClass}>{t.startWholeClassLabel}</Toggle>
		{#if !hasGate}
			<p class="chip chip--warn w-full py-1.5 whitespace-normal normal-case">{t.noGateForStage}</p>
		{/if}
		<div class="grid grid-cols-2 gap-2 border-t border-surface-100 pt-4 dark:border-white/8">
			<Button
				onclick={() => change.run(() => start.start(gapSeconds, wholeClass))}
				disabled={!hasGate || change.running}
			>
				{t.startButton}
			</Button>
			<!-- Stopping must work also while a start is being requested. -->
			<Button color="red" onclick={() => new UserAction().run(() => start.stop())}>
				{t.stopButton}
			</Button>
		</div>
	{/if}
</section>
