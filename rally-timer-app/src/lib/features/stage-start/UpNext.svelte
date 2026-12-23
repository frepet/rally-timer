<script lang="ts">
	import ClassChip from '$lib/components/ClassChip.svelte';
	import type { ScheduledStart, UpcomingStarter } from '$lib/contracts/rally';
	import type { StartSequence } from '$lib/domain/rally/startSequence';
	import { t } from '$lib/stores/locale.svelte';

	/** The drivers to get ready: those after the next one, or the class that waits. */
	let { sequence }: { sequence: StartSequence<ScheduledStart, UpcomingStarter> } = $props();

	const [second, third] = $derived(sequence.upcoming.slice(1));
	const waitingClass = $derived(sequence.waitingClass);
</script>

<section class="panel panel-body">
	{#if waitingClass.length}
		<h2 class="eyebrow mb-2">{t.nextClassPreview}</h2>
		<p class="text-xl font-semibold">
			{waitingClass[0].class_name} — {t.driversRemaining(waitingClass.length)}
		</p>
	{:else}
		<h2 class="eyebrow mb-2">{t.upNext}</h2>
		{#if second}
			<p class="text-xl font-semibold">
				{second.name}
				<ClassChip name={second.class_name} class="ml-1" />
			</p>
		{/if}
		{#if third}
			<p class="mt-1 text-lg text-surface-500 dark:text-surface-400">
				{third.name}
				<ClassChip name={third.class_name} class="ml-1" />
			</p>
		{/if}
	{/if}
</section>
