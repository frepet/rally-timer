<script lang="ts">
	import { Checkbox, Input } from 'flowbite-svelte';

	import EditActions from '$lib/components/EditActions.svelte';
	import type { DriverClass } from '$lib/contracts/classes';
	import type { Driver } from '$lib/contracts/drivers';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { RowEditor, editKeys } from '$lib/ui/rowEditor.svelte';

	import ClassSelect from './ClassSelect.svelte';
	import { deleteDriver, updateDriver } from './driverActions';

	let {
		driver,
		classes,
		onchanged
	}: { driver: Driver; classes: DriverClass[]; onchanged: () => Promise<unknown> } = $props();

	const row = new RowEditor(() => onchanged());
	let name = $state('');
	let tag = $state('');
	let classId = $state<number | null>(null);
	let keepTimes = $state(true);
	const newTag = $derived(tag.trim() || driver.tag);

	function startEditing(): void {
		({ name, tag, class_id: classId } = driver);
		keepTimes = true;
		row.open();
	}

	function save(): void {
		row.save(() =>
			updateDriver(driver.id, {
				name: name.trim() || driver.name,
				tag: newTag,
				class_id: classId ?? driver.class_id,
				keep_times: keepTimes
			})
		);
	}

	function remove(): void {
		row.remove(t.deleteDriverConfirm(driver.name), () => deleteDriver(driver.id));
	}

	const onkeydown = editKeys(save, row.cancel);
</script>

<tr>
	<td>
		{#if row.editing}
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
			{#if row.editing}
				<Input aria-label={t.rfidTag} bind:value={tag} {onkeydown} />
				{#if newTag !== driver.tag}
					<Checkbox bind:checked={keepTimes} class="mt-2">{t.keepTimesWithNewTag}</Checkbox>
				{/if}
			{:else}
				{driver.tag}
			{/if}
		</td>
	{/if}
	<td class="font-mono">{driver.rating}</td>
	{#if auth.isAdmin}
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
	{/if}
</tr>
