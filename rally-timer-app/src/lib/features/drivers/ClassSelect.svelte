<script lang="ts">
	import { Select } from 'flowbite-svelte';

	import type { DriverClass } from '$lib/contracts/drivers';
	import { t } from '$lib/stores/locale.svelte';

	let {
		id,
		classes,
		value = $bindable()
	}: {
		id?: string;
		classes: DriverClass[];
		/** Null while nothing is chosen. */
		value: number | null;
	} = $props();
</script>

<Select {id} placeholder="" aria-label={t.driverClassAriaLabel} bind:value>
	<option value={null} disabled>{t.selectClass}</option>
	{#each classes as { id, name } (id)}
		<option value={id}>{name}</option>
	{/each}
</Select>
