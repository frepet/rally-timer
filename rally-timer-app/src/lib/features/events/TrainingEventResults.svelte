<script lang="ts">
	import { eventApi } from '$lib/api/apiClient';
	import { latestAnswer } from '$lib/api/latestAnswer';
	import { startLiveRefresh } from '$lib/api/liveRefresh';
	import type { TrainingState } from '$lib/contracts/training';
	import type { AppEvent } from '$lib/domain/events/events';
	import { deleteLap } from '$lib/features/training/deleteLap';
	import TrainingResults from '$lib/features/training/TrainingResults.svelte';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	let { event }: { event: AppEvent } = $props();
	let training = $state.raw<TrainingState | null>(null);

	const deleting = new UserAction();

	const refresh = latestAnswer(
		() => eventApi(event.id).get<TrainingState>('/api/training'),
		(answer) => (training = answer)
	);

	$effect(() => startLiveRefresh(refresh, event.id));
</script>

{#if training}
	<section class="panel">
		<div class="panel-head">
			<h2 class="panel-title">{t.trainingHeading}</h2>
		</div>
		<div class="panel-body space-y-6">
			<TrainingResults
				drivers={training.drivers}
				ondeletelap={auth.isAdmin && !event.is_locked
					? (id) => deleteLap(deleting, event.id, id, refresh)
					: undefined}
			/>
		</div>
	</section>
{/if}
