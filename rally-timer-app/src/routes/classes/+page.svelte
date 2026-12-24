<script lang="ts">
	import type { DriverClass } from '$lib/contracts/drivers';
	import { classesInStartOrder } from '$lib/domain/drivers/driverLists';
	import AddClassForm from '$lib/features/classes/AddClassForm.svelte';
	import { fetchClasses } from '$lib/features/classes/classActions';
	import ClassRow from '$lib/features/classes/ClassRow.svelte';
	import { fetchDrivers } from '$lib/features/drivers/driverActions';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	/** Null until loaded. */
	let classes = $state.raw<(DriverClass & { driver_count: number })[] | null>(null);
	const loading = new UserAction();

	async function load(): Promise<void> {
		classes = classesInStartOrder(...(await Promise.all([fetchClasses(), fetchDrivers()])));
	}

	$effect(() => {
		loading.run(load);
	});
</script>

<div class="page">
	<AddClassForm onadded={load} />
	<section class="panel panel-body">
		<h2 class="panel-title mb-4">{t.classesHeading}</h2>
		<div class="overflow-x-auto">
			<table class="data-table">
				<thead>
					<tr>
						<th>{t.name}</th>
						<th class="w-32 text-right" title={t.startPriorityHigherNote}>{t.priority}</th>
						<th class="text-right">{t.driversHeading}</th>
						<th class="text-right">{t.actions}</th>
					</tr>
				</thead>
				<tbody>
					{#each classes as driverClass (driverClass.id)}
						<ClassRow {driverClass} onchanged={load} />
					{:else}
						{#if classes}
							<tr><td colspan={4} class="opacity-70">{t.noClasses}</td></tr>
						{/if}
					{/each}
				</tbody>
			</table>
		</div>
	</section>
</div>
