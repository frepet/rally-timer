<script lang="ts">
	import ClassChip from '$lib/components/ClassChip.svelte';
	import { NO_VALUE, SECOND_MS } from '$lib/domain/common/duration';
	import { startLightsAt } from '$lib/domain/rally/startSequence';
	import { t } from '$lib/stores/locale.svelte';

	import type { StageStart } from './stageStart.svelte';
	import StartLightRow from './StartLightRow.svelte';

	/** Who starts next and in how many seconds. A dark timing board also in light mode. */
	let { start, stageName }: { start: StageStart; stageName: string } = $props();

	const sequence = $derived(start.sequence);
	const next = $derived(sequence.upcoming.at(0));
	const waitingClass = $derived(sequence.waitingClass.at(0)?.class_name);
	const secondsLeft = $derived(next ? Math.ceil((next.ts_ms - start.nowMs) / SECOND_MS) : 0);

	const headline = $derived.by(() => {
		if (next) return next.name;
		if (waitingClass) return t.classDoneWaitingForStart;
		return start.schedule && sequence.noMoreDrivers ? t.noMoreDrivers : NO_VALUE;
	});
</script>

<section
	class="overflow-hidden rounded-xl bg-surface-900 text-white shadow-lg ring-1 ring-black/20 dark:ring-white/10"
>
	<div class="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-5 py-3">
		<h1 class="display text-2xl font-bold">{stageName}</h1>
		{#if next || waitingClass}
			<p class="text-sm text-surface-300">
				{next ? t.activeClassLabel : t.nextClassLabel}
				<ClassChip name={next?.class_name ?? waitingClass} class="ml-1 text-sm" />
			</p>
		{/if}
	</div>
	<div class="grid gap-6 px-5 py-6 sm:grid-cols-[1fr_auto] sm:items-center">
		<div class="min-w-0 space-y-5">
			<StartLightRow lights={startLightsAt(sequence, start.nowMs)} />
			<div class="min-w-0">
				<p class="display text-4xl leading-tight font-bold break-words sm:text-5xl">{headline}</p>
				{#if next}<p class="mt-1 text-xl text-surface-300 italic">{next.class_name}</p>{/if}
			</div>
		</div>
		<p
			class="time text-right text-8xl leading-none text-primary-500 tabular-nums sm:text-9xl"
			aria-live="polite"
		>
			{secondsLeft}
		</p>
	</div>
</section>
