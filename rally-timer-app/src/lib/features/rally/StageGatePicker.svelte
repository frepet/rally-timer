<script lang="ts">
	import { Button, Select } from 'flowbite-svelte';

	import { gateChoices } from '$lib/domain/gates/gateChoices';
	import { connectGate } from '$lib/features/gates/gateActions';
	import GateMoveDialog, { type GateMoveRequest } from '$lib/features/gates/GateMoveDialog.svelte';
	import GateOptions from '$lib/features/gates/GateOptions.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import type { RallyAdmin } from './rallyAdmin.svelte';

	/** Connects one more gate to a stage, preferring gates that are free. */
	let { rally, stageId }: { rally: RallyAdmin; stageId: number } = $props();

	const choices = $derived(gateChoices(rally.gates, rally.eventId, stageId));
	const gateIds = $derived([
		...choices.free.map((gate) => gate.id),
		...choices.held.map(({ gate }) => gate.id)
	]);
	let picked = $state<string | null>(null);
	const gateId = $derived(picked !== null && gateIds.includes(picked) ? picked : gateIds.at(0));

	let moveRequest = $state<GateMoveRequest | null>(null);
	const connecting = new UserAction();

	async function connect(id: string, move: boolean): Promise<void> {
		await connectGate(id, stageId, move);
		picked = null;
		await rally.loadGates();
	}

	/** First asks to move the gate if another event or stage holds it. */
	function assign(): void {
		const id = gateId;
		if (id === undefined) return;
		const held = choices.held.find(({ gate }) => gate.id === id);
		if (held) moveRequest = { ...held, onmove: () => connect(id, true) };
		else connecting.run(() => connect(id, false));
	}
</script>

{#if gateIds.length}
	<Select
		placeholder=""
		size="sm"
		class="w-36"
		aria-label={t.gateLabel}
		bind:value={() => gateId, (id) => (picked = id ?? null)}
	>
		<GateOptions {...choices} />
	</Select>
	<Button size="xs" onclick={assign} disabled={connecting.running}>{t.assign}</Button>
{/if}
<GateMoveDialog bind:request={moveRequest} />
