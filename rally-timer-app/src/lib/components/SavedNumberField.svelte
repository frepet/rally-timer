<script lang="ts">
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import NumberField from './NumberField.svelte';

	/** A number that is saved as soon as it is changed. */
	let {
		id,
		label,
		value,
		min,
		step,
		disabled = false,
		onsave
	}: {
		id: string;
		label: string;
		/** The saved number. */
		value: number;
		min?: number;
		step?: number;
		disabled?: boolean;
		onsave: (value: number) => Promise<unknown>;
	} = $props();

	let draft = $derived(value);
	const saving = new UserAction();

	async function save(): Promise<void> {
		// An emptied field gives null at runtime.
		const saved = draft != null && (await saving.run(() => onsave(draft), t.saveFailed));
		if (!saved) draft = value;
	}
</script>

<NumberField {id} {label} {min} {step} bind:value={draft} onchange={save} {disabled} />
