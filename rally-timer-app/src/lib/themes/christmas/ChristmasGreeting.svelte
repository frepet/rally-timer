<script lang="ts">
	import { onMount } from 'svelte';

	import { daysUntilChristmasEve } from '$lib/domain/christmas';

	import { t } from '../../stores/locale.svelte';

	let daysLeft = $state(daysUntilChristmasEve(new Date()));

	onMount(() => {
		daysLeft = daysUntilChristmasEve(new Date());
	});
</script>

<div class="greeting">
	<p class="section-heading">
		🎄 {t.christmasGreeting} 🎄
	</p>
	{#if daysLeft !== null}
		<p class="mt-0.5 text-sm text-surface-600 dark:text-surface-300">
			{t.christmasCountdown(daysLeft)}
		</p>
	{/if}
</div>

<style>
	.greeting {
		margin-bottom: 0.75rem;
	}
</style>
