<script lang="ts">
	import { TrashBinOutline } from 'flowbite-svelte-icons';

	import DropdownMenu from '$lib/components/DropdownMenu.svelte';
	import MenuItem from '$lib/components/MenuItem.svelte';
	import NameModal from '$lib/components/NameModal.svelte';
	import type { Gate } from '$lib/contracts/gates';
	import { gateLabel } from '$lib/domain/gates/gateStatus';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import { deleteGate, disconnectGate, renameGate } from './gateActions';

	/** What an admin can do to a registered gate. */
	let { gate, onchanged }: { gate: Gate; onchanged: () => Promise<unknown> } = $props();

	let renaming = $state(false);
	const change = new UserAction();

	function confirmThen(question: string, act: (gateId: string) => Promise<void>): void {
		if (!confirm(question)) return;
		change.run(async () => {
			await act(gate.id);
			await onchanged();
		});
	}

	async function rename(name: string): Promise<void> {
		await renameGate(gate.id, name || null);
		await onchanged();
	}
</script>

<DropdownMenu>
	<MenuItem onclick={() => (renaming = true)}>{t.rename}</MenuItem>
	{#if gate.assigned_event_id !== null}
		<MenuItem onclick={() => confirmThen(t.unassignGateConfirm(gateLabel(gate)), disconnectGate)}>
			{t.disconnect}
		</MenuItem>
	{/if}
	<MenuItem danger onclick={() => confirmThen(t.deleteGateConfirm(gateLabel(gate)), deleteGate)}>
		<TrashBinOutline size="xs" />
		{t.delete}
	</MenuItem>
</DropdownMenu>
<NameModal
	bind:open={renaming}
	title={t.renameGate}
	label={t.name}
	name={gate.name ?? ''}
	optional
	saveLabel={t.save}
	savingLabel={t.saving}
	onsave={rename}
/>
