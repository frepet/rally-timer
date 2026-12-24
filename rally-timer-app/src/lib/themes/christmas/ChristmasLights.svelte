<script lang="ts">
	import { onMount } from 'svelte';

	import { t } from '$lib/stores/locale.svelte';

	import { prefersReducedMotion } from './reducedMotion';

	// Spruce garland with lingonberries and a string of coloured bulbs. Like a
	// real light controller it cycles through blink programs; a click starts
	// a short disco.

	const TILE = 120;
	const BULB_COUNT = 72;
	const COLORS = ['red', 'gold', 'green', 'blue', 'pink'] as const;
	const MODES = ['twinkle', 'chase', 'alternate', 'glow'] as const;
	const MODE_MS = 11_000;
	const DISCO_MS = 6_000;

	// Deterministic pseudo-random so SSR and the browser draw the same garland
	function rng(seed: number): () => number {
		let s = seed;
		return () => {
			s = (s * 16807) % 2147483647;
			return (s - 1) / 2147483646;
		};
	}

	function garlandSvg(): string {
		const rand = rng(1225);
		const greens = ['#0b3320', '#0f3d2a', '#14532d', '#1a6b3c', '#227a46', '#2f8a52'];
		const parts: string[] = [];
		const needle = (x: number, y: number, ang: number, len: number, c: string) => {
			const x2 = x + Math.cos(ang) * len;
			const y2 = y + Math.sin(ang) * len;
			for (const dx of [-TILE, 0, TILE]) {
				parts.push(
					`<line x1='${(x + dx).toFixed(1)}' y1='${y.toFixed(1)}' x2='${(x2 + dx).toFixed(1)}' y2='${y2.toFixed(1)}' stroke='${c}' stroke-width='1.3' stroke-linecap='round'/>`
				);
			}
		};
		for (let layer = 0; layer < 3; layer++) {
			for (let x = 0; x < TILE; x += 1.6) {
				const y = 13 + Math.sin((x / TILE) * Math.PI * 2) * 2;
				const c = greens[Math.min(greens.length - 1, layer * 2 + Math.floor(rand() * 2))];
				needle(x, y, Math.PI * (1.05 + rand() * 0.35), 6 + rand() * 6, c);
				needle(x, y, Math.PI * (0.6 + rand() * 0.35), 6 + rand() * 6, c);
			}
		}
		const berries = (cx: number, cy: number) => {
			parts.push(
				`<ellipse cx='${cx - 4}' cy='${cy - 1}' rx='4' ry='1.8' fill='#2e7d32' transform='rotate(-25 ${cx - 4} ${cy - 1})'/>`,
				`<ellipse cx='${cx + 4}' cy='${cy - 1}' rx='4' ry='1.8' fill='#1b5e20' transform='rotate(25 ${cx + 4} ${cy - 1})'/>`
			);
			for (const [dx, dy, fill] of [
				[-2, 1, '#a50d26'],
				[2, 1.4, '#c8102e'],
				[0, -1.6, '#e8344a']
			] as const) {
				parts.push(
					`<circle cx='${cx + dx}' cy='${cy + dy}' r='2.5' fill='${fill}'/>`,
					`<circle cx='${cx + dx - 0.8}' cy='${cy + dy - 0.8}' r='0.7' fill='#fff' fill-opacity='.75'/>`
				);
			}
		};
		berries(28, 15);
		berries(88, 12);
		parts.push(`<circle cx='58' cy='14' r='3' fill='#f5c518' stroke='#b8860b' stroke-width='.6'/>`);
		parts.push(`<circle cx='57' cy='13' r='0.9' fill='#fff' fill-opacity='.8'/>`);
		const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${TILE}' height='26' viewBox='0 0 ${TILE} 26'>${parts.join('')}</svg>`;
		return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
	}

	const garland = garlandSvg();
	const bulbs = (() => {
		const rand = rng(2412);
		return Array.from({ length: BULB_COUNT }, (_, i) => ({
			color: COLORS[i % COLORS.length],
			tilt: (i % 2 ? 1 : -1) * (6 + rand() * 10),
			drop: rand() * 4,
			dur: 1.2 + rand() * 2.2,
			delay: -rand() * 3
		}));
	})();

	let mode = $state<(typeof MODES)[number]>('twinkle');
	let disco = $state(false);
	let discoTimer: ReturnType<typeof setTimeout> | undefined;

	function startDisco() {
		disco = true;
		clearTimeout(discoTimer);
		discoTimer = setTimeout(() => (disco = false), DISCO_MS);
	}

	onMount(() => {
		if (prefersReducedMotion()) {
			mode = 'glow';
			return;
		}
		let i = 0;
		const cycle = setInterval(() => {
			i = (i + 1) % MODES.length;
			mode = MODES[i];
		}, MODE_MS);
		return () => {
			clearInterval(cycle);
			clearTimeout(discoTimer);
		};
	});
</script>

<button
	type="button"
	class="xmas-lights mode-{mode}"
	class:disco
	style="--garland: {garland}"
	aria-label={t.christmasLightsLabel}
	title={t.christmasLightsLabel}
	onclick={startDisco}
>
	<span class="garland" aria-hidden="true"></span>
	<span class="bulbs" aria-hidden="true">
		{#each bulbs as b, i (i)}
			<span
				class="slot"
				style="--i: {i}; --tilt: {b.tilt}deg; --drop: {b.drop}px; --dur: {b.dur}s; --delay: {b.delay}s"
			>
				<span class="bulb bulb--{b.color}"></span>
			</span>
		{/each}
	</span>
</button>

<style>
	.xmas-lights {
		position: relative;
		display: block;
		width: 100%;
		height: 44px;
		margin-bottom: -14px;
		overflow: hidden;
		cursor: pointer;
		background: none;
		border: 0;
		padding: 0;
		z-index: 41;
		pointer-events: none;
	}
	/* Only the garland itself is clickable; the bulbs hang over the nav below */
	.garland {
		pointer-events: auto;
		position: absolute;
		inset: 0 0 auto;
		height: 26px;
		background-image: var(--garland);
		background-repeat: repeat-x;
		background-size: 120px 26px;
		filter: drop-shadow(0 2px 2px rgb(0 0 0 / 0.25));
	}
	.xmas-lights:focus-visible {
		outline: 2px solid var(--xmas-gold-bright);
		outline-offset: -2px;
	}

	.bulbs {
		position: absolute;
		top: 17px;
		left: 0;
		display: flex;
		pointer-events: none;
	}
	.slot {
		width: 40px;
		flex: none;
		display: flex;
		justify-content: center;
		transform: translateY(var(--drop)) rotate(var(--tilt));
		transform-origin: 50% 0;
	}

	.bulb {
		--c: #ff2d3f;
		position: relative;
		display: block;
		width: 9px;
		height: 14px;
		margin-top: 4px;
		border-radius: 50% 50% 50% 50% / 60% 60% 40% 40%;
		background: radial-gradient(circle at 35% 35%, #fff 0 12%, var(--c) 45%);
		box-shadow:
			0 0 6px 1px var(--c),
			0 0 16px 3px color-mix(in srgb, var(--c) 55%, transparent);
	}
	.bulb::before {
		/* socket */
		content: '';
		position: absolute;
		top: -5px;
		left: 1.5px;
		width: 6px;
		height: 6px;
		border-radius: 1px;
		background: #0b3320;
	}
	.bulb--red {
		--c: #ff2d3f;
	}
	.bulb--gold {
		--c: #ffcf3d;
	}
	.bulb--green {
		--c: #2dff7a;
	}
	.bulb--blue {
		--c: #3db8ff;
	}
	.bulb--pink {
		--c: #ff5fd2;
	}

	/* Blink programs */
	.mode-twinkle .bulb {
		animation: twinkle var(--dur) ease-in-out var(--delay) infinite;
	}
	.mode-chase .bulb {
		animation: twinkle 1.4s ease-in-out infinite;
		animation-delay: calc(var(--i) * -0.09s);
	}
	.mode-alternate .bulb {
		animation: twinkle 1s steps(1, end) infinite;
	}
	.mode-alternate .slot:nth-child(odd) .bulb {
		animation-delay: -0.5s;
	}
	.mode-glow .bulb {
		animation: breathe 3.2s ease-in-out infinite;
	}
	.disco .bulb {
		animation:
			twinkle 0.35s steps(1, end) infinite,
			rainbow 1.2s linear infinite;
		animation-delay: calc(var(--i) * -0.05s);
	}

	@keyframes twinkle {
		50% {
			opacity: 0.3;
			box-shadow: none;
			filter: saturate(0.6);
		}
	}
	@keyframes breathe {
		50% {
			filter: brightness(0.7);
			box-shadow: 0 0 3px var(--c);
		}
	}
	@keyframes rainbow {
		to {
			filter: hue-rotate(360deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.bulb {
			animation: none !important;
		}
	}
</style>
