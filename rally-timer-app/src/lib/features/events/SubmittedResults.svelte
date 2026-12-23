<script lang="ts">
	import type { SubmittedRallyDetail } from '$lib/contracts/submittedRallies';
	import { applyRallyRatings } from '$lib/domain/rally/displayRatings';
	import { buildRallyRows } from '$lib/domain/rally/rallyRows';
	import { buildSubmittedStages } from '$lib/domain/rally/submittedStages';
	import { applyRxRatings } from '$lib/domain/rallycross/displayRatings';
	import { isRallycrossSubmission } from '$lib/domain/rallycross/submission';
	import { buildRxDisplayFromSubmission } from '$lib/domain/rallycross/submittedDisplay';
	import RallyResults from '$lib/features/rally/RallyResults.svelte';
	import RallycrossLeaderboard from '$lib/features/rallycross/RallycrossLeaderboard.svelte';
	import { RATINGS_ENABLED } from '$lib/features/ratings/ratingsEnabled';
	import TrainingResults from '$lib/features/training/TrainingResults.svelte';

	/** The stored results of a submitted event of any type. */
	let { submission }: { submission: SubmittedRallyDetail } = $props();

	const initialRatings = $derived(
		new Map(
			submission.driver_ratings.map(({ driver_uuid, rating_before }) => [
				driver_uuid,
				rating_before
			])
		)
	);
	const rallyDisplay = $derived.by(() => {
		const stages = buildSubmittedStages(submission.results);
		const display = { rows: buildRallyRows(stages), stages };
		return RATINGS_ENABLED ? applyRallyRatings(display, initialRatings) : display;
	});
	const rallycrossDisplay = $derived.by(() => {
		const display = buildRxDisplayFromSubmission(submission.results);
		return RATINGS_ENABLED ? applyRxRatings(display, initialRatings) : display;
	});
</script>

{#if submission.event_type === 'training'}
	<TrainingResults drivers={submission.training_results} />
{:else if isRallycrossSubmission(submission.results)}
	<RallycrossLeaderboard display={rallycrossDisplay} showRatings={RATINGS_ENABLED} />
{:else}
	<RallyResults display={rallyDisplay} />
{/if}
