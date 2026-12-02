<script lang="ts">
	import { onMount } from 'svelte';

	import { adventCandlesLit } from '$lib/domain/christmas';

	import { t } from '../../stores/locale.svelte';

	// Swedish advent candlestick: four candles in a bed of moss and
	// lingonberries, one more lit each advent Sunday.

	let lit = $state(adventCandlesLit(new Date()));

	onMount(() => {
		lit = adventCandlesLit(new Date());
	});

	const candles = [0, 1, 2, 3];
</script>

<div class="advent" title={t.christmasAdvent(lit)} role="img" aria-label={t.christmasAdvent(lit)}>
	<svg viewBox="0 0 84 56" width="84" height="56" overflow="visible">
		{#each candles as i (i)}
			{@const x = 12 + i * 20}
			{@const h = 26}
			<rect x={x - 4} y={44 - h} width="8" height={h} rx="1.5" class="wax" />
			<line x1={x} y1={44 - h} x2={x} y2={44 - h - 3} stroke="#333" stroke-width="1" />
			{#if i < lit}
				<g class="flame" style="animation-delay: {i * -0.37}s">
					<ellipse cx={x} cy={44 - h - 7} rx="5" ry="8" fill="#ffcf3d" opacity="0.25" />
					<path
						d="M{x} {44 - h - 13} Q{x + 3.6} {44 - h - 6} {x} {44 - h - 2} Q{x - 3.6} {44 -
							h -
							6} {x} {44 - h - 13} Z"
						fill="#ffb627"
					/>
					<path
						d="M{x} {44 - h - 9} Q{x + 1.6} {44 - h - 5} {x} {44 - h - 3} Q{x - 1.6} {44 -
							h -
							5} {x} {44 - h - 9} Z"
						fill="#fff6c2"
					/>
				</g>
			{/if}
		{/each}
		<rect x="0" y="43" width="84" height="9" rx="3" fill="#b8860b" />
		<rect x="0" y="43" width="84" height="2.5" rx="1.2" fill="#f5c518" />
		<path
			d="M2 45 Q8 38 14 44 Q20 39 26 44 Q32 38 40 44 Q46 39 52 44 Q58 38 64 44 Q70 39 76 44 Q80 40 82 45 Z"
			fill="#1a7b4a"
		/>
		{#each [6, 23, 41, 58, 75] as bx (bx)}
			<circle cx={bx} cy="44" r="2.2" fill="#c8102e" />
			<circle cx={bx + 3} cy="45" r="2" fill="#a50d26" />
		{/each}
	</svg>
</div>

<style>
	.advent {
		display: flex;
		align-items: flex-end;
	}
	.wax {
		fill: #fdfaf2;
		stroke: rgb(0 0 0 / 0.12);
		stroke-width: 0.6;
	}
	:global(.dark) .wax {
		fill: #f3ead6;
	}
	.flame {
		transform-box: fill-box;
		transform-origin: 50% 100%;
		animation: flicker 0.9s ease-in-out infinite alternate;
	}
	@keyframes flicker {
		0% {
			transform: scale(1, 1) skewX(0deg);
		}
		40% {
			transform: scale(0.94, 1.06) skewX(3deg);
		}
		100% {
			transform: scale(1.04, 0.95) skewX(-3deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.flame {
			animation: none;
		}
	}
</style>
