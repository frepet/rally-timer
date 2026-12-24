<script lang="ts">
	import { onDestroy } from 'svelte';

	import StartControls from '$lib/features/stage-start/StartControls.svelte';
	import StartCountdown from '$lib/features/stage-start/StartCountdown.svelte';
	import StartOrderList from '$lib/features/stage-start/StartOrderList.svelte';
	import { StageStart } from '$lib/features/stage-start/stageStart.svelte';
	import UpNext from '$lib/features/stage-start/UpNext.svelte';

	import type { PageData } from './$types';

	/** The start line: counts down to every start of a stage, with lights and sound. */
	let { data }: { data: PageData } = $props();

	// Another stage is always another visit: nothing links from one start page to the next.
	// svelte-ignore state_referenced_locally
	const start = new StageStart(data.stageId);

	$effect(() => start.connect());
	onDestroy(() => start.announcer.dispose());
</script>

<div class="page grid items-start gap-6 space-y-0 lg:grid-cols-[minmax(0,1fr)_22rem]">
	<div class="space-y-6">
		<StartCountdown {start} stageName={data.stageName} />
		<UpNext sequence={start.sequence} />
	</div>
	<div class="space-y-6">
		<StartControls {start} />
		<StartOrderList {start} />
	</div>
</div>
