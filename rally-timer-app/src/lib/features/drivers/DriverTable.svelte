<script lang="ts">
	import type { DriverClass } from '$lib/contracts/classes';
	import type { Driver } from '$lib/contracts/drivers';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';

	import DriverRow from './DriverRow.svelte';

	let {
		drivers,
		classes,
		onchanged
	}: { drivers: Driver[]; classes: DriverClass[]; onchanged: () => Promise<unknown> } = $props();
</script>

<div class="overflow-x-auto pt-4">
	<table class="data-table">
		<thead>
			<tr>
				<th>{t.name}</th>
				{#if auth.isAdmin}<th>{t.tag}</th>{/if}
				<th>{t.ratingLabel}</th>
				{#if auth.isAdmin}<th class="text-right">{t.actions}</th>{/if}
			</tr>
		</thead>
		<tbody>
			{#each drivers as driver (driver.id)}
				<DriverRow {driver} {classes} {onchanged} />
			{/each}
		</tbody>
	</table>
</div>
