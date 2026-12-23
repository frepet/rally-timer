<script lang="ts">
	import { eventApi } from '$lib/api/apiClient';
	import { startLiveRefresh } from '$lib/api/liveRefresh';
	import type { TrainingState } from '$lib/contracts/training';
	import { deleteLap } from '$lib/features/training/deleteLap';
	import TrainingResults from '$lib/features/training/TrainingResults.svelte';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	let { eventId }: { eventId: number } = $props();
	let training = $state.raw<TrainingState | null>(null);

	const deleting = new UserAction();

	async function refresh(): Promise<void> {
		training = await eventApi(eventId).get('/api/training');
	}

	$effect(() => startLiveRefresh(refresh, eventId));
</script>

{#if training}
	<section class="panel">
		<div class="panel-head">
			<h2 class="panel-title">{t.trainingHeading}</h2>
		</div>
		<div class="panel-body space-y-6">
			<TrainingResults
				drivers={training.drivers}
				ondeletelap={auth.isAdmin ? (id) => deleteLap(deleting, eventId, id, refresh) : undefined}
			/>
		</div>
	</section>
{/if}
