<script lang="ts">
	import { onMount } from 'svelte';

	import { t } from '$lib/stores/locale.svelte';

	import { prefersReducedMotion } from './reducedMotion';

	// A little winter scene along the very top of the page. Every now and then
	// the Christmas express chugs across it; clicking the scene calls it early.

	const TRAIN_WIDTH = 450;
	/** How far outside the window the train starts and stops. */
	const MARGIN = 20;
	const SPEED_PX_PER_S = 120;
	const FIRST_RUN_MS = 2500;
	const MIN_GAP_MS = 30_000;
	const MAX_GAP_MS = 75_000;

	let running = $state(false);
	let duration = $state(12);
	let travel = $state(1600);
	let timer: ReturnType<typeof setTimeout> | undefined;
	let reducedMotion = false;

	function depart() {
		clearTimeout(timer);
		if (running) return;
		travel = window.innerWidth + TRAIN_WIDTH + 2 * MARGIN;
		duration = travel / SPEED_PX_PER_S;
		running = true;
	}

	function scheduleNext(delay: number) {
		clearTimeout(timer);
		if (reducedMotion) return;
		timer = setTimeout(depart, delay);
	}

	function arrived() {
		running = false;
		scheduleNext(MIN_GAP_MS + Math.random() * (MAX_GAP_MS - MIN_GAP_MS));
	}

	onMount(() => {
		reducedMotion = prefersReducedMotion();
		scheduleNext(FIRST_RUN_MS);
		return () => clearTimeout(timer);
	});

	const puffs = [0, 1, 2, 3, 4];
	const ornaments = [
		{ x: 22, y: 14, c: '#ff2d3f', d: 0 },
		{ x: 33, y: 19, c: '#ffcf3d', d: 0.4 },
		{ x: 18, y: 25, c: '#3db8ff', d: 0.8 },
		{ x: 30, y: 28, c: '#ff5fd2', d: 1.2 },
		{ x: 40, y: 27, c: '#ffcf3d', d: 0.2 }
	];
</script>

{#snippet wheel(x: number, y: number, r: number)}
	<g class="wheel">
		<circle cx={x} cy={y} {r} fill="#1f1f1f" stroke="#d4a017" stroke-width="1" />
		<line x1={x - r + 1} y1={y} x2={x + r - 1} y2={y} stroke="#d4a017" stroke-width="0.8" />
		<line x1={x} y1={y - r + 1} x2={x} y2={y + r - 1} stroke="#d4a017" stroke-width="0.8" />
		<circle cx={x} cy={y} r={r * 0.3} fill="#d4a017" />
	</g>
{/snippet}

{#snippet bogie(a: number, b: number)}
	{@render wheel(a, 39, 5)}
	{@render wheel(b, 39, 5)}
{/snippet}

<div class="xmas-track" aria-hidden="true" onclick={depart}>
	<div class="sky"></div>
	<div class="forest"></div>
	{#if running}
		<div
			class="train"
			style="--start: {-(
				TRAIN_WIDTH + MARGIN
			)}px; --travel: {travel}px; --dur: {duration}s; width: {TRAIN_WIDTH}px"
			onanimationend={(e) => e.target === e.currentTarget && arrived()}
			title={t.christmasTrainLabel}
		>
			<svg viewBox="0 0 {TRAIN_WIDTH} 46" width={TRAIN_WIDTH} height="46" overflow="visible">
				<defs>
					<linearGradient id="xmas-beam" x1="0" x2="1">
						<stop offset="0" stop-color="#fff6c2" stop-opacity="0.75" />
						<stop offset="1" stop-color="#fff6c2" stop-opacity="0" />
					</linearGradient>
				</defs>

				<!-- Couplers -->
				<rect x="2" y="34" width="316" height="2" fill="#333" />

				<!-- Caboose -->
				<g class="car" style="animation-delay: -0.3s" transform="translate(4 0)">
					<rect x="16" y="2" width="22" height="9" fill="#c8102e" />
					<rect x="14" y="0" width="26" height="3" rx="1" fill="#0b3320" />
					<rect x="22" y="4" width="10" height="5" class="window" />
					<rect x="-2" y="10" width="58" height="5" rx="2" fill="#0b3320" />
					<rect x="0" y="14" width="54" height="20" rx="2" fill="#c8102e" />
					<rect x="6" y="18" width="9" height="8" class="window" />
					<rect x="22" y="18" width="9" height="8" class="window" />
					<rect x="38" y="18" width="9" height="8" class="window" />
					<rect x="0" y="29" width="54" height="2" fill="#d4a017" />
					<circle cx="-1" cy="21" r="2.2" class="lantern" />
					<rect x="2" y="34" width="50" height="4" fill="#222" />
					{@render bogie(12, 42)}
				</g>

				<!-- Car carrier with a little rally car (in the original signal orange) -->
				<g class="car" style="animation-delay: -0.1s" transform="translate(64 0)">
					<rect x="0" y="31" width="70" height="4" fill="#7a4a24" />
					<rect x="2" y="35" width="66" height="3" fill="#222" />
					<g transform="translate(7 2)">
						<rect x="-3" y="12" width="7" height="2" fill="#222" />
						<rect x="0" y="13" width="2" height="9" fill="#222" />
						<path
							d="M0 21 L8 21 L16 12 L38 12 L46 21 L54 21 Q56 21 56 24 L56 28 L0 28 Z"
							fill="#ef562f"
						/>
						<path d="M17.5 14 L25 14 L25 20 L11.5 20 Z" fill="#bfe3ff" />
						<path d="M27 14 L36.5 14 L42.5 20 L27 20 Z" fill="#bfe3ff" />
						<path d="M15 12.5 Q27 7.5 39 12.5 Z" fill="#fff" />
						<circle cx="27" cy="24.5" r="3.2" fill="#fff" />
						<text x="27" y="26.4" font-size="5" font-weight="700" text-anchor="middle" fill="#111"
							>1</text
						>
						<circle cx="54.5" cy="22.5" r="1.3" fill="#fff6c2" />
						<circle cx="12" cy="28.5" r="3.6" fill="#1f1f1f" />
						<circle cx="45" cy="28.5" r="3.6" fill="#1f1f1f" />
					</g>
					{@render bogie(12, 58)}
				</g>

				<!-- Christmas tree wagon -->
				<g class="car" style="animation-delay: -0.5s" transform="translate(140 0)">
					<rect x="0" y="31" width="56" height="4" fill="#7a4a24" />
					<rect x="2" y="35" width="52" height="3" fill="#222" />
					<rect x="25" y="27" width="6" height="4" fill="#5b3a1e" />
					<polygon points="28,8 8,29 48,29" fill="#14532d" />
					<polygon points="28,4 12,20 44,20" fill="#1a7b4a" />
					<polygon points="28,0 16,12 40,12" fill="#26995d" />
					<path
						d="M15 17 Q28 22 41 16 M12 25 Q28 30 45 24"
						stroke="#f5c518"
						stroke-width="0.8"
						fill="none"
					/>
					<polygon
						points="28,-6 29.4,-2.5 33,-2.3 30.2,0 31.2,3.5 28,1.5 24.8,3.5 25.8,0 23,-2.3 26.6,-2.5"
						fill="#f5c518"
						class="star"
					/>
					{#each ornaments as o, i (i)}
						<circle
							cx={o.x}
							cy={o.y}
							r="1.7"
							fill={o.c}
							class="ornament"
							style="animation-delay: {o.d}s"
						/>
					{/each}
					{@render bogie(12, 44)}
				</g>

				<!-- Presents wagon -->
				<g class="car" style="animation-delay: -0.2s" transform="translate(202 0)">
					<rect x="6" y="8" width="16" height="13" fill="#ffcf3d" />
					<rect x="12.5" y="8" width="3" height="13" fill="#c8102e" />
					<rect x="6" y="12.5" width="16" height="3" fill="#c8102e" />
					<ellipse cx="11.5" cy="6.5" rx="3" ry="2" fill="#c8102e" />
					<ellipse cx="16.5" cy="6.5" rx="3" ry="2" fill="#c8102e" />
					<rect x="24" y="3" width="14" height="18" fill="#c8102e" />
					<rect x="29.5" y="3" width="3" height="18" fill="#f5c518" />
					<ellipse cx="28.5" cy="1.8" rx="2.6" ry="1.8" fill="#f5c518" />
					<ellipse cx="33.5" cy="1.8" rx="2.6" ry="1.8" fill="#f5c518" />
					<rect x="40" y="11" width="15" height="10" fill="#3db8ff" />
					<rect x="46" y="11" width="3" height="10" fill="#fff" />
					<rect x="40" y="14.5" width="15" height="3" fill="#fff" />
					<rect x="0" y="20" width="60" height="14" rx="2" fill="#1a7b4a" />
					<rect x="0" y="20" width="60" height="2.5" fill="#d4a017" />
					<rect x="0" y="29" width="60" height="1.5" fill="#d4a017" />
					<rect x="2" y="34" width="56" height="4" fill="#222" />
					{@render bogie(12, 48)}
				</g>

				<!-- Coal tender -->
				<g class="car" style="animation-delay: -0.4s" transform="translate(268 0)">
					<path d="M2 17 Q6 10 10 15 Q14 9 19 14 Q24 10 28 15 Q33 9 38 17 Z" fill="#1f1f1f" />
					<path
						d="M8 12.5 Q10 11 12 12.5 M24 12.2 Q27 10.8 29 12.2"
						stroke="#fff"
						stroke-width="1.4"
						fill="none"
					/>
					<rect x="0" y="16" width="40" height="18" rx="2" fill="#0b3320" />
					<rect x="0" y="28" width="40" height="2" fill="#d4a017" />
					<rect x="2" y="34" width="36" height="4" fill="#222" />
					{@render bogie(10, 30)}
				</g>

				<!-- Locomotive -->
				<g class="car loco" transform="translate(314 0)">
					{#each puffs as p (p)}
						<circle cx="62" cy="1" r="4" class="puff" style="animation-delay: {p * 0.32}s" />
					{/each}
					<polygon points="80,8 132,-2 132,26 80,15" fill="url(#xmas-beam)" class="beam" />
					<rect x="0" y="8" width="26" height="26" fill="#c8102e" />
					<rect x="-3" y="4" width="32" height="5" rx="2" fill="#0b3320" />
					<rect x="6" y="12" width="14" height="9" class="window" />
					<rect x="24" y="16" width="48" height="16" rx="6" fill="#c8102e" />
					<rect x="34" y="16" width="3" height="16" fill="#d4a017" />
					<rect x="48" y="16" width="3" height="16" fill="#d4a017" />
					<rect x="60" y="16" width="3" height="16" fill="#d4a017" />
					<rect x="38" y="10" width="10" height="7" rx="4" fill="#d4a017" />
					<rect x="58" y="3" width="8" height="14" fill="#1f1f1f" />
					<rect x="55" y="0" width="14" height="4" rx="1" fill="#1f1f1f" />
					<rect x="70" y="15" width="7" height="18" rx="2" fill="#1f1f1f" />
					<rect x="71" y="8" width="7" height="7" fill="#333" />
					<circle cx="78" cy="11.5" r="2.6" fill="#fff6c2" />
					<circle cx="73.5" cy="24" r="3.6" fill="none" stroke="#26995d" stroke-width="2.4" />
					<circle cx="73.5" cy="27.6" r="1.3" fill="#c8102e" />
					<rect x="0" y="32" width="78" height="4" fill="#222" />
					<polygon points="76,30 89,43 76,43" fill="#333" stroke="#d4a017" stroke-width="0.8" />
					{@render wheel(12, 39.5, 4.5)}
					{@render wheel(34, 37, 7)}
					{@render wheel(52, 37, 7)}
					{@render wheel(70, 39.5, 4.5)}
					<line x1="34" y1="37" x2="52" y2="37" stroke="#d4a017" stroke-width="2" class="rod" />
				</g>
			</svg>
		</div>
	{/if}
	<div class="rails"></div>
</div>

<style>
	.xmas-track {
		position: relative;
		height: 54px;
		overflow: hidden;
		cursor: pointer;
		background: linear-gradient(#dcebf5, #f4f8fb 70%);
	}
	:global(.dark) .xmas-track {
		background: linear-gradient(#060d1c, #0f1d33 75%);
	}

	/* Twinkling stars (only visible at night) */
	.sky {
		position: absolute;
		inset: 0 0 18px;
		opacity: 0;
		background-image:
			radial-gradient(1px 1px at 20px 8px, #fff, transparent),
			radial-gradient(1px 1px at 95px 22px, #fff, transparent),
			radial-gradient(1.5px 1.5px at 160px 6px, #ffe9a8, transparent),
			radial-gradient(1px 1px at 230px 17px, #fff, transparent),
			radial-gradient(1px 1px at 300px 4px, #fff, transparent);
		background-size: 330px 36px;
		animation: sky-twinkle 4s ease-in-out infinite alternate;
	}
	:global(.dark) .sky {
		opacity: 1;
	}
	@keyframes sky-twinkle {
		to {
			filter: brightness(0.45);
		}
	}

	/* Snowy spruce silhouettes along the horizon */
	.forest {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 6px;
		height: 30px;
		opacity: 0.35;
		background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='30'%3E%3Cg fill='%231a7b4a'%3E%3Cpolygon points='14,4 4,30 24,30'/%3E%3Cpolygon points='36,12 28,30 44,30'/%3E%3Cpolygon points='70,0 58,30 82,30'/%3E%3Cpolygon points='98,14 90,30 106,30'/%3E%3Cpolygon points='122,6 112,30 132,30'/%3E%3C/g%3E%3Cg fill='%23fff'%3E%3Cpolygon points='14,4 11,12 17,12'/%3E%3Cpolygon points='70,0 66,10 74,10'/%3E%3Cpolygon points='122,6 119,13 125,13'/%3E%3C/g%3E%3C/svg%3E")
			repeat-x bottom left / 140px 30px;
	}
	:global(.dark) .forest {
		opacity: 0.5;
	}

	.rails {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		height: 8px;
		background:
			linear-gradient(#9aa5ad, #6b757c) 0 1px / 100% 2px no-repeat,
			repeating-linear-gradient(90deg, #6b4a2b 0 4px, transparent 4px 14px) 0 3px / 100% 3px
				no-repeat,
			linear-gradient(#fff, #e9f0f5);
		box-shadow: 0 -2px 4px rgb(255 255 255 / 0.6);
	}
	:global(.dark) .rails {
		background:
			linear-gradient(#9aa5ad, #6b757c) 0 1px / 100% 2px no-repeat,
			repeating-linear-gradient(90deg, #4a3320 0 4px, transparent 4px 14px) 0 3px / 100% 3px
				no-repeat,
			linear-gradient(#dfe8ef, #b9c6d0);
		box-shadow: 0 -2px 6px rgb(255 255 255 / 0.15);
	}

	.train {
		position: absolute;
		left: 0;
		bottom: 5px;
		height: 46px;
		transform: translateX(var(--start));
		animation: chug var(--dur) linear forwards;
		pointer-events: none;
	}
	@keyframes chug {
		from {
			transform: translateX(var(--start));
		}
		to {
			transform: translateX(calc(var(--start) + var(--travel)));
		}
	}

	.train svg {
		overflow: visible;
		display: block;
	}

	/* `translate` composes with each car's SVG transform attribute */
	.car {
		animation: bob 0.5s ease-in-out infinite alternate;
	}
	@keyframes bob {
		to {
			translate: 0 -0.8px;
		}
	}

	.wheel {
		transform-box: fill-box;
		transform-origin: center;
		animation: spin 0.55s linear infinite;
	}
	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}
	.rod {
		animation: rod 0.55s linear infinite;
	}
	@keyframes rod {
		0% {
			translate: 0 -3px;
		}
		25% {
			translate: 3px 0;
		}
		50% {
			translate: 0 3px;
		}
		75% {
			translate: -3px 0;
		}
		100% {
			translate: 0 -3px;
		}
	}

	.window {
		fill: #ffd76a;
		filter: drop-shadow(0 0 2px #ffd76a);
	}
	.lantern {
		fill: #ff3b3b;
		animation: blink 0.9s steps(2, jump-none) infinite;
	}
	.ornament {
		animation: blink 1.6s ease-in-out infinite;
	}
	.star {
		filter: drop-shadow(0 0 3px #f5c518);
	}
	@keyframes blink {
		50% {
			opacity: 0.25;
		}
	}

	.beam {
		opacity: 0.35;
	}
	:global(.dark) .beam {
		opacity: 1;
	}

	.puff {
		fill: #d9e0e6;
		stroke: rgb(110 125 140 / 0.5);
		stroke-width: 0.6;
		opacity: 0;
		transform-box: fill-box;
		transform-origin: center;
		animation: puff 1.6s ease-out infinite;
	}
	:global(.dark) .puff {
		fill: #fff;
		stroke: rgb(120 140 160 / 0.45);
	}
	@keyframes puff {
		0% {
			opacity: 0.95;
			transform: translate(0, 0) scale(0.5);
		}
		100% {
			opacity: 0;
			transform: translate(-34px, -8px) scale(2.1);
		}
	}
</style>
