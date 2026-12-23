<script lang="ts">
	import { Toggle } from 'flowbite-svelte';

	import { onGatePass } from '$lib/api/serverEvents';
	import { primeAudio, scheduleTone } from '$lib/audio/beep';
	import { FINISH_CHIME } from '$lib/audio/tones';
	import type { GatePassMessage } from '$lib/contracts/gates';
	import { SECOND_MS } from '$lib/domain/common/duration';
	import { t } from '$lib/stores/locale.svelte';

	/** Plays a chime when a car passes one of the gates. Independent of the start's sound. */
	let { gateIds }: { gateIds: string[] } = $props();

	/** A tag is often read several times while it passes. */
	const REPEATED_READ_MS = 3 * SECOND_MS;
	let enabled = $state(false);

	$effect(() => {
		if (!enabled) return;
		const lastChimeByTag: Record<string, number> = {};
		return onGatePass(({ gate_id, tag }: GatePassMessage) => {
			const now = Date.now();
			if (!gateIds.includes(gate_id)) return;
			if (now - (lastChimeByTag[tag] ?? 0) < REPEATED_READ_MS) return;
			lastChimeByTag[tag] = now;
			for (const { tone, delaySec } of FINISH_CHIME) scheduleTone(tone, delaySec);
		});
	});
</script>

<div class="space-y-1">
	<!-- The browser only allows sound that was turned on by the user, here. -->
	<Toggle bind:checked={enabled} onchange={() => primeAudio()}>{t.finishBeepLabel}</Toggle>
	<p class="hint text-xs">{t.finishBeepHint}</p>
</div>
