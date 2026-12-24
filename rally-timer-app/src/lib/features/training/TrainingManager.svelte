<script lang="ts">
	import { startLiveRefresh } from '$lib/api/liveRefresh';
	import { closeAudio } from '$lib/audio/beep';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import { deleteLap } from './deleteLap';
	import { TrainingAdmin } from './trainingAdmin.svelte';
	import TrainingConfigPanel from './TrainingConfigPanel.svelte';
	import TrainingResults from './TrainingResults.svelte';

	/** Remounted when the event changes, so `eventId` is fixed here. */
	let {
		eventId,
		eventName,
		onsubmitted
	}: { eventId: number; eventName: string; onsubmitted: () => void } = $props();

	// svelte-ignore state_referenced_locally
	const training = new TrainingAdmin(eventId);
	const loading = new UserAction();
	const deleting = new UserAction();

	$effect(() => {
		loading.run(() => training.loadGates());
		const stopRefreshing = startLiveRefresh(training.refresh, eventId);
		return () => {
			stopRefreshing();
			closeAudio();
		};
	});
</script>

{#if training.state}
	<div class="page">
		<TrainingConfigPanel {training} config={training.state} {eventName} {onsubmitted} />
		<TrainingResults
			drivers={training.state.drivers}
			ondeletelap={(id) => deleteLap(deleting, eventId, id, training.refresh)}
		/>
	</div>
{/if}
