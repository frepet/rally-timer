<script lang="ts">
	import type { Gate } from '$lib/contracts/gates';
	import { gateLabel, isGateOnline } from '$lib/domain/gates/gateStatus';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import { disconnectGate } from './gateActions';

	/** A gate that times a stage, with a button to disconnect it. */
	let { gate, ondisconnected }: { gate: Gate; ondisconnected: () => Promise<unknown> } = $props();

	const online = $derived(isGateOnline(gate));
	const disconnect = new UserAction();

	function confirmDisconnect(): void {
		if (!confirm(t.unassignGateFromStageConfirm(gateLabel(gate)))) return;
		disconnect.run(async () => {
			await disconnectGate(gate.id);
			await ondisconnected();
		});
	}
</script>

<span
	class="flex items-center gap-1.5 rounded-md bg-white px-2 py-0.5 text-sm ring-1 ring-surface-200 dark:bg-white/5 dark:ring-white/10"
>
	<span class="status-dot {online ? 'status-dot--ok' : 'status-dot--off'}"></span>
	<span class="font-mono text-xs text-surface-700 dark:text-surface-200">{gateLabel(gate)}</span>
	<span class="text-xs text-surface-500 dark:text-surface-400"
		>{online ? t.gateOnline : t.gateOffline}</span
	>
	{#if auth.isAdmin}<button
			type="button"
			class="ml-0.5 text-surface-400 hover:text-red-500"
			onclick={confirmDisconnect}
			disabled={disconnect.running}
			aria-label={t.disconnectGateTitle}
			title={t.disconnectGateTitle}>×</button
		>{/if}
</span>
