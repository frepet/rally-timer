<script lang="ts">
	import { onMount } from 'svelte';

	import { t } from '$lib/stores/locale.svelte';

	import { prefersReducedMotion } from './reducedMotion';

	// A tomte who now and then peeks up from the bottom corner to say God Jul.

	const FIRST_PEEK_MS = 20_000;
	const PEEK_MS = 4_500;
	const MIN_GAP_MS = 60_000;
	const MAX_GAP_MS = 140_000;

	let peeking = $state(false);

	onMount(() => {
		if (prefersReducedMotion()) return;
		let timer: ReturnType<typeof setTimeout>;
		const peek = () => {
			peeking = true;
			timer = setTimeout(() => {
				peeking = false;
				timer = setTimeout(peek, MIN_GAP_MS + Math.random() * (MAX_GAP_MS - MIN_GAP_MS));
			}, PEEK_MS);
		};
		timer = setTimeout(peek, FIRST_PEEK_MS);
		return () => clearTimeout(timer);
	});
</script>

<div class="tomte" class:peeking aria-hidden="true">
	<span class="bubble">{t.christmasGreeting}</span>
	<svg viewBox="0 0 64 70" width="64" height="70">
		<path d="M10 40 Q32 -14 56 26 L60 40 Z" fill="#c8102e" />
		<circle cx="58" cy="28" r="5" fill="#fff" />
		<rect x="8" y="36" width="48" height="8" rx="4" fill="#fff" />
		<ellipse cx="32" cy="50" rx="18" ry="12" fill="#f2c9a5" />
		<path d="M10 52 Q32 86 54 52 Q46 62 32 60 Q18 62 10 52 Z" fill="#fff" />
		<circle cx="32" cy="52" r="5" fill="#e8907a" />
		<circle cx="24" cy="47" r="1.6" fill="#222" class="eye" />
		<circle cx="40" cy="47" r="1.6" fill="#222" class="eye" />
		<rect x="4" y="66" width="56" height="10" rx="4" fill="#6b7280" />
	</svg>
</div>

<style>
	.tomte {
		position: fixed;
		right: 22px;
		bottom: -2px;
		z-index: 30;
		pointer-events: none;
		transform: translateY(100%);
		transition: transform 700ms cubic-bezier(0.34, 1.56, 0.64, 1);
	}
	.peeking {
		transform: translateY(14px);
	}
	.tomte svg {
		display: block;
		filter: drop-shadow(0 -2px 4px rgb(0 0 0 / 0.2));
	}
	.bubble {
		position: absolute;
		right: 50px;
		top: -6px;
		white-space: nowrap;
		border-radius: 999px;
		padding: 0.25rem 0.7rem;
		font-family: var(--font-display);
		font-weight: 700;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		font-size: 0.85rem;
		color: #fff;
		background: var(--xmas-red);
		box-shadow: 0 2px 8px rgb(0 0 0 / 0.25);
		opacity: 0;
		transition: opacity 300ms 500ms;
	}
	.peeking .bubble {
		opacity: 1;
	}
	.eye {
		animation: blink-eyes 3s infinite;
		transform-box: fill-box;
		transform-origin: center;
	}
	@keyframes blink-eyes {
		0%,
		92%,
		100% {
			transform: scaleY(1);
		}
		95% {
			transform: scaleY(0.1);
		}
	}
</style>
