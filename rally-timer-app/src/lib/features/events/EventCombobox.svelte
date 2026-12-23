<script lang="ts">
	import { tick } from 'svelte';
	import { ChevronDownOutline, SearchOutline } from 'flowbite-svelte-icons';

	import { filterEvents } from '$lib/domain/events/eventList';
	import type { AppEvent } from '$lib/domain/events/events';
	import { t } from '$lib/stores/locale.svelte';
	import { eventTypeLabel } from '$lib/ui/eventType';
	import { localDate } from '$lib/ui/localDate';

	import EventOption from './EventOption.svelte';

	/** Picks an event from a menu with a search field. */
	let {
		id,
		events,
		selectedId,
		onselect,
		automaticLabel,
		disabled = false,
		prominent = false
	}: {
		id: string;
		events: AppEvent[];
		selectedId: number | null;
		/** Gets null for the automatic choice. */
		onselect: (id: number | null) => void;
		/** Adds a first option, with this name, that picks no event in particular. */
		automaticLabel?: string;
		disabled?: boolean;
		/** Looks like a page heading instead of a form field. */
		prominent?: boolean;
	} = $props();

	let root = $state<HTMLDivElement>();
	let input = $state<HTMLInputElement>();
	let list = $state<HTMLUListElement>();
	let open = $state(false);
	let query = $state('');
	let highlighted = $state(0);

	const selected = $derived(events.find((event) => event.id === selectedId));
	/** What the menu lists; null is the automatic choice. */
	const options = $derived<(AppEvent | null)[]>([
		...filterEvents(automaticLabel ? [{ name: automaticLabel }] : [], query).map(() => null),
		...filterEvents(events, query)
	]);
	const listId = $derived(`${id}-options`);
	const optionId = (option: AppEvent | null): string => `${id}-option-${option?.id ?? 'automatic'}`;

	async function show(): Promise<void> {
		query = '';
		highlighted = Math.max(
			0,
			options.findIndex((option) => (option?.id ?? null) === selectedId)
		);
		open = true;
		await tick();
		input?.focus();
		keepHighlightedVisible();
	}

	function close(): void {
		open = false;
	}

	function choose(option: AppEvent | null): void {
		close();
		const optionEventId = option?.id ?? null;
		if (optionEventId !== selectedId) onselect(optionEventId);
	}

	function keepHighlightedVisible(): void {
		list?.children[highlighted]?.scrollIntoView({ block: 'nearest' });
	}

	async function highlight(index: number): Promise<void> {
		highlighted = Math.max(0, Math.min(options.length - 1, index));
		await tick();
		keepHighlightedVisible();
	}

	function onkeydown(event: KeyboardEvent): void {
		const keys: Record<string, () => void> = {
			ArrowDown: () => highlight(highlighted + 1),
			ArrowUp: () => highlight(highlighted - 1),
			Enter: () => options.length > 0 && choose(options[highlighted])
		};
		if (!(event.key in keys)) return;
		event.preventDefault();
		keys[event.key]();
	}

	function onWindowPointerdown(event: PointerEvent): void {
		if (!root?.contains(event.target as Node)) close();
	}
</script>

<svelte:window
	onpointerdown={onWindowPointerdown}
	onkeydown={(event) => event.key === 'Escape' && close()}
/>

<div class="relative" bind:this={root}>
	<button
		type="button"
		class="trigger"
		class:trigger--prominent={prominent}
		aria-haspopup="listbox"
		aria-expanded={open}
		{disabled}
		onclick={() => (open ? close() : show())}
	>
		<span class="min-w-0 flex-1 text-left">
			<span
				class="trigger-title block truncate font-semibold text-surface-900 dark:text-white"
				class:trigger-title--prominent={prominent}
			>
				{selected?.name ?? automaticLabel ?? t.eventSearchPlaceholder}
			</span>
			{#if selected}
				<span class="mt-0.5 flex items-center gap-2 text-xs text-surface-500 dark:text-surface-400">
					<span>{eventTypeLabel(selected.type)}</span>
					<span aria-hidden="true">·</span>
					<span class="num">{localDate(selected.created_at)}</span>
				</span>
			{:else if automaticLabel}
				<span class="mt-0.5 block text-xs text-surface-500 dark:text-surface-400">
					{t.eventHomepage}
				</span>
			{/if}
		</span>
		<ChevronDownOutline
			class="h-4 w-4 shrink-0 text-surface-400 transition-transform {open ? 'rotate-180' : ''}"
		/>
	</button>

	{#if open}
		<div class="popover">
			<div class="relative border-b border-surface-100 p-2 dark:border-white/8">
				<SearchOutline
					class="pointer-events-none absolute top-1/2 left-5 h-4 w-4 -translate-y-1/2 text-surface-400"
				/>
				<input
					bind:this={input}
					bind:value={query}
					type="search"
					role="combobox"
					aria-label={t.eventSearchLabel}
					aria-expanded="true"
					aria-controls={listId}
					aria-activedescendant={highlighted < options.length
						? optionId(options[highlighted])
						: undefined}
					placeholder={t.eventSearchPlaceholder}
					class="w-full rounded-lg border-0 bg-surface-50 py-2.5 pr-3 pl-9 text-sm text-surface-900 ring-1 ring-surface-200 outline-none placeholder:text-surface-400 focus:ring-2 focus:ring-primary-500 dark:bg-white/5 dark:text-white dark:ring-white/10 dark:focus:ring-primary-500"
					oninput={() => highlight(0)}
					{onkeydown}
				/>
			</div>

			<ul id={listId} bind:this={list} role="listbox" class="max-h-72 overflow-y-auto p-1.5">
				{#each options as option, i (option?.id)}
					<EventOption
						id={optionId(option)}
						event={option}
						automaticLabel={automaticLabel ?? ''}
						selected={(option?.id ?? null) === selectedId}
						highlighted={i === highlighted}
						onhover={() => (highlighted = i)}
						onclick={() => choose(option)}
					/>
				{:else}
					<li class="hint px-3 py-8 text-center">{t.eventSearchEmpty}</li>
				{/each}
			</ul>
		</div>
	{/if}
</div>

<style>
	.trigger {
		display: flex;
		width: 100%;
		align-items: center;
		gap: 0.75rem;
		border-radius: 0.75rem;
		background: color-mix(in srgb, var(--color-surface-50) 85%, transparent);
		padding: 0.625rem 0.75rem;
		box-shadow: inset 0 0 0 1px var(--color-surface-200);
		transition:
			box-shadow 120ms,
			background-color 120ms;
	}
	.trigger:hover {
		background: var(--color-surface-100);
	}
	.trigger:disabled {
		cursor: wait;
		opacity: 0.6;
	}
	.trigger--prominent {
		min-height: 4.25rem;
		background: #fff;
		padding: 0.75rem 1rem;
		box-shadow:
			0 1px 2px rgb(15 23 42 / 0.05),
			inset 0 0 0 1px rgb(15 23 42 / 0.05);
	}
	.trigger-title--prominent {
		font-family: var(--font-display);
		font-size: 1.25rem;
		line-height: 1;
		font-weight: 700;
		letter-spacing: 0.025em;
		text-transform: uppercase;
	}
	.trigger:focus-visible {
		outline: none;
		box-shadow: inset 0 0 0 2px var(--color-primary-500);
	}
	.popover {
		position: absolute;
		top: calc(100% + 0.5rem);
		right: 0;
		z-index: 50;
		width: min(24rem, calc(100vw - 2rem));
		overflow: hidden;
		border-radius: 0.875rem;
		background: #fff;
		box-shadow:
			0 18px 45px rgb(15 23 42 / 0.18),
			0 0 0 1px rgb(15 23 42 / 0.08);
	}
	:global(.dark) .trigger {
		background: rgb(255 255 255 / 0.04);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.1);
	}
	:global(.dark) .trigger:hover {
		background: rgb(255 255 255 / 0.08);
	}
	:global(.dark) .trigger--prominent {
		background: var(--color-surface-850);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.08);
	}
	:global(.dark) .trigger--prominent:hover {
		background: var(--color-surface-800);
	}
	:global(.dark) .popover {
		background: var(--color-surface-800);
		box-shadow: 0 18px 45px rgb(0 0 0 / 0.4);
	}
</style>
