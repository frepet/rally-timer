<script lang="ts">
	import { Button, Input, Modal } from 'flowbite-svelte';

	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	let {
		open = $bindable(),
		title,
		label,
		name = '',
		optional = false,
		saveLabel,
		savingLabel,
		onsave
	}: {
		open: boolean;
		title: string;
		label: string;
		/** The name to start from. */
		name?: string;
		/** Whether the name can be left empty. */
		optional?: boolean;
		saveLabel: string;
		savingLabel: string;
		onsave: (name: string) => Promise<unknown>;
	} = $props();

	const action = new UserAction();
	// Starts over from the given name every time the dialog opens, but not when the page refreshes.
	const initial = $derived(open ? name : null);
	let draft = $derived(initial ?? '');
	const valid = $derived(optional || draft.trim() !== '');

	async function save(): Promise<void> {
		if (valid && (await action.run(() => onsave(draft.trim())))) open = false;
	}
</script>

<Modal {title} bind:open size="sm" autoclose={false}>
	<div class="flex flex-col gap-4">
		<Input
			bind:value={draft}
			placeholder={label}
			aria-label={label}
			onkeydown={(e) => e.key === 'Enter' && save()}
		/>
		<div class="flex justify-end gap-2">
			<Button color="light" onclick={() => (open = false)}>{t.cancel}</Button>
			<Button onclick={save} disabled={action.running || !valid}>
				{action.running ? savingLabel : saveLabel}
			</Button>
		</div>
	</div>
</Modal>
