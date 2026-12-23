<script lang="ts">
	import { Button, Input, Modal } from 'flowbite-svelte';

	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	let {
		open = $bindable(),
		title,
		label,
		name = '',
		saveLabel,
		savingLabel,
		onsave
	}: {
		open: boolean;
		title: string;
		label: string;
		/** The name to start from. */
		name?: string;
		saveLabel: string;
		savingLabel: string;
		onsave: (name: string) => Promise<unknown>;
	} = $props();

	const action = new UserAction();
	// Starts over from the given name every time the dialog opens.
	let draft = $derived(open ? name : '');

	async function save(): Promise<void> {
		const wanted = draft.trim();
		if (wanted && (await action.run(() => onsave(wanted)))) open = false;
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
			<Button onclick={save} disabled={action.running || !draft.trim()}>
				{action.running ? savingLabel : saveLabel}
			</Button>
		</div>
	</div>
</Modal>
