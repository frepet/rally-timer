<script lang="ts">
	import type { AppEvent, EventType } from '$lib/domain/events/events';

	import RallycrossEventResults from './RallycrossEventResults.svelte';
	import RallyEventResults from './RallyEventResults.svelte';
	import RelayEventResults from './RelayEventResults.svelte';
	import TrainingEventResults from './TrainingEventResults.svelte';

	/** The live results of an event of any type. */
	let { event }: { event: AppEvent } = $props();

	const VIEWS = {
		rally: RallyEventResults,
		rallycross: RallycrossEventResults,
		relay: RelayEventResults,
		training: TrainingEventResults
	} satisfies Record<EventType, unknown>;
	const View = $derived(VIEWS[event.type]);
</script>

<div class="page">
	<View eventId={event.id} />
</div>
