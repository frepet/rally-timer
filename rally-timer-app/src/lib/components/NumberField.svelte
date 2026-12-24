<script lang="ts">
	import { Input } from 'flowbite-svelte';

	let {
		id,
		label,
		value = $bindable(),
		min = 0,
		step = 1,
		disabled = false,
		onchange
	}: {
		id: string;
		label: string;
		value: number;
		min?: number;
		step?: number;
		disabled?: boolean;
		onchange?: () => void;
	} = $props();
</script>

<div>
	<label for={id} class="field-label">{label}</label>
	<Input {id} type="number" {min} {step} bind:value {onchange} {disabled} />
</div>
