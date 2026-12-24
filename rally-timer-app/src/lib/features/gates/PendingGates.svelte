<script lang="ts">
	import { Button } from 'flowbite-svelte';

	import type { Gate } from '$lib/contracts/gates';
	import { gateLabel } from '$lib/domain/gates/gateStatus';
	import { t } from '$lib/stores/locale.svelte';
	import { timeAgo } from '$lib/ui/timeAgo';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import { setGateStatus } from './gateActions';
	import GateIdentity from './GateIdentity.svelte';

	/** Newly connected gates, which record nothing until an admin accepts them. */
	let { gates, onchanged }: { gates: Gate[]; onchanged: () => Promise<unknown> } = $props();

	const decision = new UserAction();

	function decide(gate: Gate, status: 'accepted' | 'rejected'): void {
		const question = status === 'accepted' ? t.acceptGateConfirm : t.rejectGateConfirm;
		if (!confirm(question(gateLabel(gate)))) return;
		decision.run(async () => {
			await setGateStatus(gate.id, status);
			await onchanged();
		});
	}
</script>

<section class="panel panel-body ring-2 ring-amber-300 dark:ring-amber-600/60">
	<div class="mb-4 flex items-center gap-3">
		<span class="chip chip--warn text-sm">{gates.length}</span>
		<h2 class="panel-title">{t.pendingGatesHeading}</h2>
	</div>
	<div class="overflow-x-auto">
		<table class="data-table">
			<thead>
				<tr>
					<th>{t.nameIdHeader}</th>
					<th>{t.lastSeenHeader}</th>
					<th class="text-right">{t.actions}</th>
				</tr>
			</thead>
			<tbody>
				{#each gates as gate (gate.id)}
					<tr>
						<td><GateIdentity {gate} /></td>
						<td>{timeAgo(gate.last_seen)}</td>
						<td>
							<div class="flex items-center justify-end gap-2">
								<Button
									size="xs"
									color="green"
									onclick={() => decide(gate, 'accepted')}
									disabled={decision.running}
								>
									{t.acceptGate}
								</Button>
								<Button
									size="xs"
									color="red"
									onclick={() => decide(gate, 'rejected')}
									disabled={decision.running}
								>
									{t.rejectGate}
								</Button>
							</div>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>
