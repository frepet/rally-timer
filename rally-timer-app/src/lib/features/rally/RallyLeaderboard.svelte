<script lang="ts">
	import ClassChip from '$lib/components/ClassChip.svelte';
	import PositionBadge from '$lib/components/PositionBadge.svelte';
	import Stat from '$lib/components/Stat.svelte';
	import { formatMs } from '$lib/domain/common/duration';
	import type { DisplayRallyRow } from '$lib/domain/rally/display';
	import RatingDelta from '$lib/features/ratings/RatingDelta.svelte';
	import { t } from '$lib/stores/locale.svelte';

	import DnfHint from './DnfHint.svelte';
	import PenaltyStat from './PenaltyStat.svelte';
	import TimeGaps from './TimeGaps.svelte';

	/** Total times over all stages. */
	let { rows }: { rows: DisplayRallyRow[] } = $props();

	// There is only more than one group of finished stages while a stage is live.
	const grouped = $derived(rows.filter((row) => row.group_leader).length > 1);
</script>

<section class="panel overflow-hidden">
	<div class="panel-head">
		<h2 class="panel-title">{t.rallyLeaderboard}</h2>
	</div>
	{#if rows.length}
		<div class="timing-list">
			{#each rows as row (row.driver_uuid)}
				{#if grouped && row.group_leader}
					<div class="group-divider" role="separator">
						<span>{t.stagesCompletedGroup(row.finished_stages)}</span>
					</div>
				{/if}
				<div class="timing-row">
					<PositionBadge position={row.position} />
					<div class="min-w-0">
						<p class="truncate font-semibold text-surface-900 dark:text-white">
							{row.driver_name}
						</p>
						<div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
							<ClassChip name={row.class_name} />
							{#if row.dnf_count > 0}
								<DnfHint class="chip chip--danger">{t.dnfStatLabel(row.dnf_count)}</DnfHint>
							{/if}
							<PenaltyStat ms={row.penalty_ms} />
							{#if row.rating !== undefined}
								<Stat label={t.ratingLabel} class="text-violet-700 dark:text-violet-400">
									{row.rating}
									<RatingDelta delta={row.rating_delta} parentheses />
								</Stat>
							{/if}
						</div>
					</div>
					<div class="flex flex-col items-end">
						<span class="time text-xl text-surface-900 sm:text-2xl dark:text-white">
							{formatMs(row.total_ms)}
						</span>
						{#if !row.group_leader}<TimeGaps {...row} />{/if}
					</div>
				</div>
			{/each}
		</div>
	{:else}
		<div class="p-4 sm:p-6"><p class="empty">{t.noResultsYet}</p></div>
	{/if}
</section>

<style>
	.group-divider {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding: 0.5rem 1rem;
		background-color: var(--color-surface-50);
		font-size: 0.68rem;
		font-weight: 600;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--color-surface-500);
	}
	.group-divider::after {
		content: '';
		flex: 1;
		height: 1px;
		background-color: var(--color-surface-200);
	}
	:global(.dark) .group-divider {
		background-color: rgb(255 255 255 / 0.03);
		color: var(--color-surface-400);
	}
	:global(.dark) .group-divider::after {
		background-color: rgb(255 255 255 / 0.1);
	}
</style>
