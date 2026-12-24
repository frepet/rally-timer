<script lang="ts">
	import { onMount } from 'svelte';

	import { isDarkMode } from '$lib/ui/darkMode.svelte';

	import { prefersReducedMotion } from './reducedMotion';

	// Gentle snowfall behind the page content (panels are opaque, so it only
	// shows in the gaps and never sits on top of text).

	let canvas: HTMLCanvasElement;

	type Flake = { x: number; y: number; r: number; vy: number; sway: number; phase: number };

	onMount(() => {
		if (prefersReducedMotion()) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		let flakes: Flake[] = [];
		let width = 0;
		let height = 0;
		let frame = 0;
		let last = performance.now();

		const spawn = (y: number): Flake => ({
			x: Math.random() * width,
			y,
			r: 0.8 + Math.random() * 2.2,
			vy: 18 + Math.random() * 40,
			sway: 8 + Math.random() * 18,
			phase: Math.random() * Math.PI * 2
		});

		function resize() {
			const dpr = Math.min(window.devicePixelRatio || 1, 2);
			width = window.innerWidth;
			height = window.innerHeight;
			canvas.width = width * dpr;
			canvas.height = height * dpr;
			ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
			const count = Math.min(160, Math.round((width * height) / 12_000));
			flakes = Array.from({ length: count }, () => spawn(Math.random() * height));
		}

		function draw(now: number) {
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			const dark = isDarkMode();
			ctx!.clearRect(0, 0, width, height);
			ctx!.fillStyle = dark ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.95)';
			ctx!.strokeStyle = dark ? 'transparent' : 'rgba(110,140,170,0.35)';
			for (const f of flakes) {
				f.y += f.vy * dt;
				f.phase += dt;
				const x = f.x + Math.sin(f.phase) * f.sway;
				if (f.y - f.r > height) Object.assign(f, spawn(-5));
				ctx!.beginPath();
				ctx!.arc(x, f.y, f.r, 0, Math.PI * 2);
				ctx!.fill();
				ctx!.stroke();
			}
			frame = requestAnimationFrame(draw);
		}

		resize();
		window.addEventListener('resize', resize);
		frame = requestAnimationFrame(draw);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener('resize', resize);
		};
	});
</script>

<canvas bind:this={canvas} class="snow" aria-hidden="true"></canvas>

<style>
	.snow {
		position: fixed;
		inset: 0;
		width: 100vw;
		height: 100vh;
		z-index: -1;
		pointer-events: none;
	}
</style>
