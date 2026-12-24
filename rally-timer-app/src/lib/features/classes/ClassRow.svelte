<script lang="ts">
	import { Input } from 'flowbite-svelte';

	import ClassChip from '$lib/components/ClassChip.svelte';
	import EditActions from '$lib/components/EditActions.svelte';
	import type { DriverClass } from '$lib/contracts/classes';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import { deleteClass, updateClass } from './classActions';

	let {
		driverClass,
		onchanged
	}: { driverClass: DriverClass & { driver_count: number }; onchanged: () => Promise<unknown> } =
		$props();

	let editing = $state(false);
	let name = $state('');
	let priority = $state(0);
	const change = new UserAction();

	function startEditing(): void {
		({ name, start_priority: priority } = driverClass);
		editing = true;
	}

	async function save(): Promise<void> {
		const saved = await change.run(async () => {
			await updateClass(driverClass.id, {
				name: name.trim() || driverClass.name,
				start_priority: priority
			});
			await onchanged();
		}, t.saveFailed);
		if (saved) editing = false;
	}

	function remove(): void {
		const { id, name, driver_count } = driverClass;
		const warning = driver_count > 0 ? t.deleteClassDriverWarning(driver_count) : '';
		if (!confirm(t.deleteClassConfirm(name, warning))) return;
		change.run(async () => {
			await deleteClass(id);
			await onchanged();
		});
	}

	function onkeydown(e: KeyboardEvent): void {
		if (e.key === 'Enter') save();
		if (e.key === 'Escape') editing = false;
	}
</script>

<tr>
	<td>
		{#if editing}
			<Input aria-label={t.className} bind:value={name} {onkeydown} />
		{:else}
			<ClassChip name={driverClass.name} class="text-xs" />
		{/if}
	</td>
	<td class="text-right">
		{#if editing}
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
			{editing}
			busy={change.running}
			onedit={startEditing}
			ondelete={remove}
			onsave={save}
			oncancel={() => (editing = false)}
		/>
	</td>
</tr>
