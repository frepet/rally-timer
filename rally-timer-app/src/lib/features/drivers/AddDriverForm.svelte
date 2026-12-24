<script lang="ts">
	import { Button, Input } from 'flowbite-svelte';
	import { onDestroy, tick } from 'svelte';

	import type { DriverClass } from '$lib/contracts/classes';
	import type { Gate } from '$lib/contracts/gates';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import ClassSelect from './ClassSelect.svelte';
	import { createDriver } from './driverActions';
	import { lastUsedClass, rememberUsedClass } from './lastUsedClass';
	import TagCapture from './TagCapture.svelte';

	/** Made for adding many drivers in a row, typing their tags or reading them at a gate. */
	let {
		classes,
		gates,
		onadded
	}: { classes: DriverClass[]; gates: Gate[]; onadded: () => Promise<unknown> } = $props();

	const FLASH_MS = 500;

	let name = $state('');
	let tag = $state('');
	let classId = $derived(lastUsedClass(classes));
	let tagInput = $state<HTMLInputElement>();
	let capturing = $state(false);
	let flashing = $state(false);
	let flashTimer: ReturnType<typeof setTimeout> | undefined;
	const addition = new UserAction();

	async function add(): Promise<void> {
		const driver = { name: name.trim(), tag: tag.trim(), class_id: classId };
		const { class_id } = driver;
		if (!driver.name || !driver.tag || class_id === null) return;
		const added = await addition.run(async () => {
			await createDriver({ ...driver, class_id });
			rememberUsedClass(class_id);
			await onadded();
		});
		if (added) name = tag = '';
		await tick();
		tagInput?.focus();
	}

	function capture(captured: string, addNow: boolean): void {
		tag = captured;
		flashing = true;
		clearTimeout(flashTimer);
		flashTimer = setTimeout(() => (flashing = false), FLASH_MS);
		if (addNow) add();
	}
	onDestroy(() => clearTimeout(flashTimer));

	function cancelCapture(): void {
		capturing = false;
		tag = '';
	}
</script>

<section class="panel panel-body">
	<h2 class="panel-title mb-4">{t.addDriver}</h2>
	<form
		onsubmit={(e) => {
			e.preventDefault();
			add();
		}}
	>
		<div class="grid grid-cols-1 gap-3 md:grid-cols-4">
			<div>
				<label for="newName" class="field-label">{t.name}</label>
				<Input id="newName" bind:value={name} placeholder={t.driverName} />
			</div>
			<div>
				<label for="newClass" class="field-label">{t.classHeader}</label>
				<ClassSelect id="newClass" {classes} bind:value={classId} />
			</div>
			<div>
				<label for="newTag" class="field-label">{t.rfidTag}</label>
				<Input
					id="newTag"
					bind:elementRef={tagInput}
					bind:value={tag}
					placeholder={capturing ? t.waitingForGate : t.scanTag}
					class={flashing ? 'ring-2 ring-green-500' : ''}
					disabled={capturing}
				/>
			</div>
			<TagCapture {gates} bind:active={capturing} oncapture={capture} />
		</div>
		<div class="mt-4 flex justify-end gap-3">
			{#if capturing}
				<Button type="button" color="yellow" class="w-32" onclick={cancelCapture}>
					{t.cancelCapture}
				</Button>
			{/if}
			<Button type="submit" class="w-32" disabled={addition.running}>{t.add}</Button>
		</div>
	</form>
</section>
