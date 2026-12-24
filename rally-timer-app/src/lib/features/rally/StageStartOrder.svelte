<script lang="ts">
	import { api } from '$lib/api/apiClient';
	import ClassChip from '$lib/components/ClassChip.svelte';
	import type { StageSchedule } from '$lib/contracts/rally';
	import type { DisplayStageRow } from '$lib/domain/rally/display';
	import { driversToStart, type StartListEntry } from '$lib/domain/rally/startSequence';
	import { t } from '$lib/stores/locale.svelte';

	/** Who is still to start on a stage. */
	let {
		stageId,
		rows
	}: {
		stageId: number;
		/** The stage's results; the list is fetched again when they are. */
		rows: DisplayStageRow[];
	} = $props();

	let waiting = $state.raw<StartListEntry[]>([]);

	$effect(() => {
		void rows;
		let outdated = false;
		api
			.get<StageSchedule>(`/api/stage/${stageId}/schedule`)
			.then(({ scheduled, remaining, server_now_ms }) => {
				if (!outdated) waiting = driversToStart(scheduled, remaining, server_now_ms);
			})
			.catch((e) => console.warn('Could not load the start order', e));
		return () => {
			outdated = true;
		};
	});
</script>

{#if waiting.length}
	<div class="panel-section">
		<h3 class="eyebrow mb-2">{t.startOrder}</h3>
		<ol class="grid gap-x-6 gap-y-1 sm:grid-cols-2">
			{#each waiting as driver (driver.driver_id)}
				<li class="flex items-center gap-3 text-sm">
					<span class="time w-6 text-right text-base text-surface-400 dark:text-surface-500">
						{driver.position}
					</span>
					<span class="truncate font-medium text-surface-900 dark:text-white">{driver.name}</span>
					<ClassChip name={driver.class_name} />
				</li>
			{/each}
		</ol>
	</div>
	<h3 class="eyebrow px-4 pt-3 sm:px-6">{t.resultsSubheading}</h3>
{/if}
