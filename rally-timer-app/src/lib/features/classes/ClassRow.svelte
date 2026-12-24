<script lang="ts">
	import { Input } from 'flowbite-svelte';

	import ClassChip from '$lib/components/ClassChip.svelte';
	import EditActions from '$lib/components/EditActions.svelte';
	import type { DriverClass } from '$lib/contracts/classes';
	import { t } from '$lib/stores/locale.svelte';
	import { RowEditor, editKeys } from '$lib/ui/rowEditor.svelte';

	import { deleteClass, updateClass } from './classActions';

	let {
		driverClass,
		onchanged
	}: { driverClass: DriverClass & { driver_count: number }; onchanged: () => Promise<unknown> } =
		$props();

	const row = new RowEditor(() => onchanged());
	let name = $state('');
	/** Nothing when the field is emptied. */
	let priority = $state<number>();

	function startEditing(): void {
		({ name, start_priority: priority } = driverClass);
		row.open();
	}

	function save(): void {
		row.save(() =>
			updateClass(driverClass.id, {
				name: name.trim() || driverClass.name,
				start_priority: priority ?? driverClass.start_priority
			})
		);
	}

	function remove(): void {
		const { id, name, driver_count } = driverClass;
		const warning = driver_count > 0 ? t.deleteClassDriverWarning(driver_count) : '';
		row.remove(t.deleteClassConfirm(name, warning), () => deleteClass(id));
	}

	const onkeydown = editKeys(save, row.cancel);
</script>

<tr>
	<td>
		{#if row.editing}
			<Input aria-label={t.className} bind:value={name} {onkeydown} />
		{:else}
			<ClassChip name={driverClass.name} class="text-xs" />
		{/if}
	</td>
	<td class="text-right">
		{#if row.editing}
			<Input
				aria-label={t.startPriorityAriaLabel}
				type="number"
				bind:value={priority}
				class="ml-auto w-24 text-right"
				{onkeydown}
			/>
		{:else}
			{driverClass.start_priority}
		{/if}
	</td>
	<td class="text-right">{driverClass.driver_count}</td>
	<td>
		<EditActions
			editing={row.editing}
			busy={row.busy}
			onedit={startEditing}
			ondelete={remove}
			onsave={save}
			oncancel={row.cancel}
		/>
	</td>
</tr>
