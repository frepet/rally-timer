<script lang="ts">
	import type { RallyDisplay } from '$lib/domain/rally/displayRatings';

	import RallyLeaderboard from './RallyLeaderboard.svelte';
	import StageLeaderboard from './StageLeaderboard.svelte';

	/** The results of a rally, live or submitted. */
	let { display }: { display: RallyDisplay } = $props();
</script>

<div class="grid items-start gap-6 xl:grid-cols-2">
	<RallyLeaderboard rows={display.rows} />
	<StageLeaderboard stages={display.stages} />
</div>
