<script lang="ts">
	import { Badge } from 'flowbite-svelte';

	import SavedNumberField from '$lib/components/SavedNumberField.svelte';
	import type { RelayConfig } from '$lib/contracts/relay';
	import { SECOND_MS, secondsToMs } from '$lib/domain/common/duration';
	import EventGateSelect from '$lib/features/gates/EventGateSelect.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { localClock } from '$lib/ui/localDate';

	import type { RelayAdmin } from './relayAdmin.svelte';
	import RelayRaceControl from './RelayRaceControl.svelte';

	/** The rules of a relay, and the buttons that start and end it. */
	let { relay, config }: { relay: RelayAdmin; config: RelayConfig } = $props();

	const started = $derived(config.started_at !== null);
</script>

<section class="panel panel-body">
	<div class="mb-3 flex flex-wrap items-baseline justify-between gap-2">
		<h2 class="panel-title">{t.relayHeading}</h2>
		{#if config.started_at !== null}
			<Badge color={config.closed_at === null ? 'green' : 'gray'}>
				{t.relayStartedAt(localClock(config.started_at, { seconds: true }))}
			</Badge>
		{/if}
	</div>

	<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
		<EventGateSelect
			id="relay-gate"
			label={t.finishGate}
			eventId={relay.eventId}
			gates={relay.gates}
			gateId={config.gate_id}
			emptyLabel={t.chooseGate}
			onpick={(gateId) => relay.connectGate(gateId)}
		/>
		<SavedNumberField
			id="relay-laps"
			label={t.relayRequiredLaps}
			value={config.required_laps}
			min={1}
			disabled={started}
			onsave={(required_laps) => relay.updateConfig({ required_laps })}
		/>
		<SavedNumberField
			id="relay-min-change"
			label={t.relayMinChange}
			value={config.min_change_ms / SECOND_MS}
			disabled={started}
			onsave={(seconds) => relay.updateConfig({ min_change_ms: secondsToMs(seconds) })}
		/>
		<SavedNumberField
			id="relay-cooldown"
			label={t.gateCooldownLabel}
			value={config.cooldown_ms / SECOND_MS}
			step={0.1}
			disabled={started}
			onsave={(seconds) => relay.updateConfig({ cooldown_ms: secondsToMs(seconds) })}
		/>
	</div>
	<p class="hint mt-2 text-xs">{started ? t.relayRulesLocked : t.relayMinChangeHint}</p>
	{#if started && config.closed_at === null && !config.gate_id}
		<p class="mt-2 text-sm text-amber-700 dark:text-amber-300">{t.relayGateRunningWarning}</p>
	{/if}
	<RelayRaceControl {relay} {started} ended={config.closed_at !== null} />
</section>
