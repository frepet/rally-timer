<script lang="ts">
	import type { StageStatus } from '$lib/domain/rally/display';

	import { stageStatusLabel } from './stageStatusLabel';

	/** One stage in the stage picker's strip. */
	let {
		number,
		name,
		status,
		selected,
		onclick
	}: {
		number: number;
		name: string;
		status: StageStatus;
		selected: boolean;
		onclick: () => void;
	} = $props();
</script>

<button
	type="button"
	role="tab"
	tabindex="-1"
	aria-selected={selected}
	title="{name} — {stageStatusLabel(status)}"
	class="tile tile--{status}"
	{onclick}
>
	{number}
</button>

<style>
	.tile {
		position: relative;
		display: inline-flex;
		height: 2.25rem;
		min-width: 2.25rem;
		flex-shrink: 0;
		align-items: center;
		justify-content: center;
		border-radius: 0.375rem;
		padding-inline: 0.5rem;
		font-family: var(--font-display);
		font-size: 1.05rem;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		cursor: inherit;
		color: var(--color-surface-600);
		background-color: #fff;
		box-shadow: inset 0 0 0 1px var(--color-surface-200);
		transition:
			background-color 120ms,
			color 120ms;
	}
	.tile:hover {
		color: var(--color-surface-900);
	}
	/* Status marker: a small bar along the bottom edge */
	.tile::after {
		content: '';
		position: absolute;
		inset-inline: 0.45rem;
		bottom: 0.2rem;
		height: 2px;
		border-radius: 1px;
		background-color: var(--color-surface-300);
	}
	.tile--live::after {
		background-color: var(--color-ok);
	}
	.tile--upcoming::after {
		background-color: var(--color-upcoming);
		opacity: 0.8;
	}
	.tile--upcoming {
		color: var(--color-surface-400);
		background-color: transparent;
		box-shadow: inset 0 0 0 1px var(--color-surface-200);
	}
	.tile--live {
		box-shadow: inset 0 0 0 1.5px var(--color-ok);
	}
	.tile[aria-selected='true'] {
		color: #fff;
		background-color: var(--color-primary-600);
		box-shadow: none;
	}
	.tile[aria-selected='true']::after {
		background-color: rgb(255 255 255 / 0.75);
	}

	:global(.dark) .tile {
		color: var(--color-surface-300);
		background-color: rgb(255 255 255 / 0.06);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.08);
	}
	:global(.dark) .tile:hover {
		color: #fff;
	}
	:global(.dark) .tile--upcoming {
		color: var(--color-surface-500);
		background-color: transparent;
	}
	:global(.dark) .tile--live {
		box-shadow: inset 0 0 0 1.5px var(--color-ok);
	}
	:global(.dark) .tile[aria-selected='true'] {
		color: #fff;
		background-color: var(--color-primary-600);
		box-shadow: none;
	}
</style>
