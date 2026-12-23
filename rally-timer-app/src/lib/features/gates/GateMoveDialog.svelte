<script module lang="ts">
	import type { Gate } from '$lib/contracts/gates';
	import type { HeldGate } from '$lib/domain/gates/gateChoices';

	export type GateMoveRequest = HeldGate<Gate> & {
		/** Runs after the gate is released, to assign it here. */
		onmoved: () => void | Promise<void>;
		/** Runs when the user keeps the gate where it is. */
		oncancel?: () => void;
	};
</script>

<script lang="ts">
	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import { gateLabel } from '$lib/domain/gates/gateStatus';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import { disconnectGate } from './gateActions';

	/** Asks before a gate is taken from the event or stage that holds it. */
	let { request = $bindable() }: { request: GateMoveRequest | null } = $props();
	const move = new UserAction();

	function cancel(): void {
		request?.oncancel?.();
		request = null;
	}

	async function confirm(): Promise<void> {
		if (!request) return;
		const { gate, onmoved } = request;
		await move.run(async () => {
			await disconnectGate(gate.id);
			request = null;
			await onmoved();
		}, t.gateMoveFailed);
	}
</script>

<ConfirmModal
	open={request !== null}
	title={t.gateMoveTitle}
	description={request ? t.gateMoveBody(gateLabel(request.gate), request.holder) : ''}
	confirmLabel={t.gateMoveConfirm}
	busyLabel={t.gateMoving}
	busy={move.running}
	color="primary"
	onconfirm={confirm}
	oncancel={cancel}
/>
