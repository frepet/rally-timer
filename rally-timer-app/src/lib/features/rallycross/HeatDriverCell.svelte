<script lang="ts">
	import ClassChip from '$lib/components/ClassChip.svelte';
	import { t } from '$lib/stores/locale.svelte';

	/** The table cell that names a driver, in every table of heats and standings. */
	let { driver }: { driver: { driver_name: string; class_name: string | null; dnf?: boolean } } =
		$props();
</script>

<td>
	<span class="font-semibold">{driver.driver_name}</span>
	<ClassChip name={driver.class_name} class="ml-1" />
	{#if driver.dnf}<span class="chip chip--danger ml-1">{t.dnf}</span>{/if}
</td>
