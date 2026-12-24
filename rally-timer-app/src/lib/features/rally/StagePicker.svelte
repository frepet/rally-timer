<script lang="ts">
	import { ChevronLeftOutline, ChevronRightOutline } from 'flowbite-svelte-icons';

	import type { StageStatus } from '$lib/domain/rally/display';
	import { stepStage } from '$lib/domain/rally/stagePicker';
	import { t } from '$lib/stores/locale.svelte';
	import { dragScroll } from '$lib/ui/dragScroll';
	import { edgeFade } from '$lib/ui/edgeFade';

	import { stageStatusLabel } from './stageStatusLabel';
	import StageTile from './StageTile.svelte';

	/** Steps through the stages of a rally, or picks one from a strip of numbered tiles. */
	let {
		stages,
		active,
		onselect
	}: {
		stages: { name: string; status: StageStatus }[];
		active: string | null;
		onselect: (name: string) => void;
	} = $props();

	const names = $derived(stages.map((s) => s.name));
	const activeIndex = $derived(active === null ? -1 : names.indexOf(active));
	const current = $derived(activeIndex >= 0 ? stages[activeIndex] : null);

	let strip = $state<HTMLElement>();

	// Keep the selected tile visible when selection changes (prev/next, keys).
	$effect(() => {
		const i = activeIndex;
		if (!strip || i < 0) return;
		const tile = strip.children[i] as HTMLElement | undefined;
		if (!tile) return;
		// Scroll only the strip (scrollIntoView would also scroll the page).
		const left = tile.offsetLeft - strip.clientWidth / 2 + tile.offsetWidth / 2;
		strip.scrollTo({ left, behavior: 'smooth' });
	});

	function step(delta: -1 | 1): void {
		const next = stepStage(names, active, delta);
		if (next !== null && next !== active) onselect(next);
	}

	function onkeydown(e: KeyboardEvent): void {
		if (e.key === 'ArrowLeft') {
			e.preventDefault();
			step(-1);
		} else if (e.key === 'ArrowRight') {
			e.preventDefault();
			step(1);
		}
	}

	const STATUS_DOTS: Record<StageStatus, string> = {
		live: 'status-dot--live',
		upcoming: 'status-dot--upcoming',
		closed: 'status-dot--off'
	};
</script>

<div class="space-y-2.5">
	<!-- Current stage with prev/next -->
	<div class="flex items-center gap-2">
		<button
			type="button"
			class="icon-btn"
			aria-label={t.stagePrev}
			title={t.stagePrev}
			disabled={activeIndex <= 0}
			onclick={() => step(-1)}
		>
			<ChevronLeftOutline size="sm" />
		</button>
		<div class="min-w-0 flex-1 text-center">
			{#if current}
				<p
					class="display truncate text-lg leading-tight font-bold text-surface-900 dark:text-white"
				>
					{current.name}
				</p>
				<p class="flex items-center justify-center gap-1.5 text-xs text-surface-500">
					<span class="status-dot {STATUS_DOTS[current.status]}"></span>
					{stageStatusLabel(current.status)}
					<span class="text-surface-300 dark:text-surface-600">·</span>
					<span class="num">{t.stageCounter(activeIndex + 1, stages.length)}</span>
				</p>
			{/if}
		</div>
		<button
			type="button"
			class="icon-btn"
			aria-label={t.stageNext}
			title={t.stageNext}
			disabled={activeIndex < 0 || activeIndex >= stages.length - 1}
			onclick={() => step(1)}
		>
			<ChevronRightOutline size="sm" />
		</button>
	</div>

	<!-- One tile per stage, single scrollable row -->
	<div
		bind:this={strip}
		role="tablist"
		tabindex="0"
		aria-label={t.stagePickerLabel}
		class="strip relative flex gap-1.5 overflow-x-auto rounded-lg bg-surface-100 p-1.5 dark:bg-white/5"
		use:edgeFade={'x'}
		use:dragScroll
		{onkeydown}
	>
		{#each stages as s, i (s.name)}
			<StageTile
				number={i + 1}
				name={s.name}
				status={s.status}
				selected={s.name === active}
				onclick={() => onselect(s.name)}
			/>
		{/each}
	</div>
</div>

<style>
	.strip {
		cursor: grab;
		user-select: none;
		-webkit-user-select: none;
		--fade: 2.5rem;
	}
	.strip:global(.is-dragging) {
		cursor: grabbing;
	}
	.strip:global(.is-dragging) > :global(*) {
		pointer-events: none;
	}
	.strip:focus-visible {
		outline: 2px solid var(--color-primary-500);
		outline-offset: 2px;
	}
</style>
