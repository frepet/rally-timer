<script lang="ts">
	import { Input, Toggle } from 'flowbite-svelte';

	import { t } from '$lib/stores/locale.svelte';

	/** Chooses how much slower than a driver's best a lap can be to be shown. */
	let {
		defaultPercent,
		onchange
	}: {
		defaultPercent: number;
		/** Gets null when every lap is to be shown. */
		onchange: (percent: number | null) => void;
	} = $props();

	let enabled = $state(true);
	let percent = $derived(defaultPercent);

	function update(): void {
		// An emptied field gives null at runtime.
		onchange(enabled ? (percent ?? 0) : null);
	}
</script>

<div class="flex flex-wrap items-end gap-3">
	<Toggle bind:checked={enabled} onchange={update}>{t.trainingChartFilter}</Toggle>
	<label class="block w-28">
		<span class="field-label">{t.trainingChartThreshold}</span>
		<span class="flex items-center gap-1">
			<Input
				type="number"
				min="0"
				step="5"
				bind:value={percent}
				oninput={update}
				disabled={!enabled}
			/>
			<span class="text-sm text-surface-500">%</span>
		</span>
	</label>
</div>
