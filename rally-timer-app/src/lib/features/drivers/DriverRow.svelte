<script lang="ts">
	import { Input } from 'flowbite-svelte';

	import EditActions from '$lib/components/EditActions.svelte';
	import type { DriverClass } from '$lib/contracts/classes';
	import type { Driver } from '$lib/contracts/drivers';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import ClassSelect from './ClassSelect.svelte';
	import { deleteDriver, updateDriver } from './driverActions';

	let {
		driver,
		classes,
		onchanged
	}: { driver: Driver; classes: DriverClass[]; onchanged: () => Promise<unknown> } = $props();

	let editing = $state(false);
	let name = $state('');
	let tag = $state('');
	let classId = $state<number | null>(null);
	const change = new UserAction();

	function startEditing(): void {
		({ name, tag, class_id: classId } = driver);
		editing = true;
	}

	async function save(): Promise<void> {
		const saved = await change.run(async () => {
			await updateDriver(driver.id, {
				name: name.trim() || driver.name,
				tag: tag.trim() || driver.tag,
				class_id: classId ?? driver.class_id
			});
			await onchanged();
		}, t.saveFailed);
		if (saved) editing = false;
	}

	function remove(): void {
		if (!confirm(t.deleteDriverConfirm(driver.name))) return;
		change.run(async () => {
			await deleteDriver(driver.id);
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
			<div class="flex flex-col gap-2">
				<Input aria-label={t.driverName} bind:value={name} {onkeydown} />
				<ClassSelect {classes} bind:value={classId} />
			</div>
		{:else}
			{driver.name}
		{/if}
	</td>
	{#if auth.isAdmin}
		<td>
			{#if editing}
				<Input aria-label={t.rfidTag} bind:value={tag} {onkeydown} />
			{:else}
				{driver.tag}
			{/if}
		</td>
	{/if}
	<td class="font-mono">{driver.rating}</td>
	{#if auth.isAdmin}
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
	{/if}
</tr>
