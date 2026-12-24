<script lang="ts">
	import { START_LIGHTS, type StartLights } from '$lib/domain/rally/startSequence';

	/** The lights fill up from the right. */
	let { lights }: { lights: StartLights } = $props();
</script>

<div class="flex gap-3 sm:gap-4" aria-hidden="true">
	{#each { length: START_LIGHTS }, i}
		<div class="light light--{START_LIGHTS - i <= lights.lit ? lights.color : 'off'}"></div>
	{/each}
</div>

<style>
	.light {
		height: 2.5rem;
		width: 2.5rem;
		border: 2px solid rgb(255 255 255 / 0.2);
		border-radius: 50%;
		background-color: rgb(255 255 255 / 0.04);
		transition:
			background-color 120ms ease,
			box-shadow 120ms ease;
	}
	.light--amber {
		background-color: var(--color-warn);
		box-shadow: 0 0 18px rgb(245 158 11 / 0.9);
	}
	.light--green {
		background-color: #16a34a;
		box-shadow: 0 0 18px rgb(22 163 74 / 0.9);
	}
	@media (min-width: 40rem) {
		.light {
			height: 3rem;
			width: 3rem;
		}
	}
</style>
