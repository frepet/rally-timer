<script lang="ts">
	import { untrack } from 'svelte';

	import { AutoSave } from '$lib/ui/autoSave.svelte';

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

	const autoSave = new AutoSave<number>((number) => onsave(number));
	// Only a new saved number replaces what is being typed: not every refresh of the
	// page, and not the steps on the way while it is still being saved.
	let settled = untrack(() => value);
	const saved = $derived(autoSave.running ? settled : (settled = value));
	let draft = $derived(saved);

	async function save(): Promise<void> {
		// An emptied field gives null at runtime.
		if (draft == null || !(await autoSave.save(draft))) draft = saved;
	}
</script>

<NumberField {id} {label} {min} {step} bind:value={draft} onchange={save} {disabled} />
