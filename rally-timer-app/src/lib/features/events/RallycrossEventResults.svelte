<script lang="ts">
	import { eventApi } from '$lib/api/apiClient';
	import { startLiveRefresh } from '$lib/api/liveRefresh';
	import type { LiveHeatResponse } from '$lib/contracts/rallycross';
	import type { AppEvent } from '$lib/domain/events/events';
	import type { RxLiveHeatDisplay } from '$lib/domain/rallycross/display';
	import { applyRxRatings, ratingsBefore } from '$lib/domain/rallycross/displayRatings';
	import type { OverallResult } from '$lib/domain/rallycross/heat';
	import { buildRxDisplay, rankHeatEntries } from '$lib/domain/rallycross/liveDisplay';
	import RallycrossLeaderboard from '$lib/features/rallycross/RallycrossLeaderboard.svelte';
	import { RATINGS_ENABLED } from '$lib/features/ratings/ratingsEnabled';
	import { t } from '$lib/stores/locale.svelte';

	let { event }: { event: AppEvent } = $props();

	/** Null until loaded. */
	let leaderboard = $state.raw<OverallResult[] | null>(null);
	let live = $state.raw<LiveHeatResponse>({ heat: null, results: [] });

	const display = $derived.by(() => {
		const results = leaderboard ?? [];
		const unrated = buildRxDisplay(results);
		return RATINGS_ENABLED ? applyRxRatings(unrated, ratingsBefore(results)) : unrated;
	});
	const liveHeat = $derived<RxLiveHeatDisplay | null>(
		live.heat && {
			number: live.heat.number,
			required_laps: live.heat.required_laps,
			entries: rankHeatEntries(live.results)
		}
	);

	async function refresh(): Promise<void> {
		const api = eventApi(event.id);
		[leaderboard, live] = await Promise.all([
			api.get<OverallResult[]>('/api/rallycross/leaderboard'),
			api.get<LiveHeatResponse>('/api/rallycross/live')
		]);
	}

	$effect(() => startLiveRefresh(refresh, event.id));
</script>

{#if leaderboard}
	<div class="flex flex-wrap items-center gap-3">
		<h2 class="panel-title">{t.rxHeading}</h2>
		{#if liveHeat}
			<span class="chip chip--ok">
				<span class="status-dot status-dot--live"></span>
				{t.rxStatusHeatInProgress(liveHeat.number)}
			</span>
		{/if}
	</div>
	{#if leaderboard.length || liveHeat}
		<RallycrossLeaderboard {display} live={liveHeat} showRatings={RATINGS_ENABLED} />
	{:else}
		<p class="empty">{t.rxWaitingForHeats}</p>
	{/if}
{/if}
