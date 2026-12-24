<script lang="ts">
	import EditActions from '$lib/components/EditActions.svelte';
	import RssiReading from '$lib/components/RssiReading.svelte';
	import type { StageTimingEvent } from '$lib/contracts/rally';
	import {
		formatTimestamp,
		parseDateTimeInput,
		toDateTimeInput
	} from '$lib/domain/common/dateTime';
	import { NO_VALUE } from '$lib/domain/common/duration';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { RowEditor, editKeys } from '$lib/ui/rowEditor.svelte';

	import { deleteStageEvent, moveStageEvent } from './stageEventActions';

	/** One start or finish, whose time can be corrected. */
	let { event, onchanged }: { event: StageTimingEvent; onchanged: () => Promise<unknown> } =
		$props();

	const kindLabel = $derived(event.kind === 'start' ? t.kindStart : t.kindFinish);
	/** The time being entered. */
	let draft = $state('');
	const row = new RowEditor(() => onchanged());

	function startEditing(): void {
		draft = toDateTimeInput(event.timestamp);
		row.open();
	}

	function save(): void {
		const timestamp = parseDateTimeInput(draft);
		if (timestamp === null) {
			alert(t.invalidDatetime);
			return;
		}
		row.save(() => moveStageEvent(event, timestamp));
	}

	function remove(): void {
		row.remove(t.deleteEventConfirm(kindLabel, event.id), () => deleteStageEvent(event));
	}

	const onkeydown = editKeys(save, row.cancel);
</script>

<tr>
	<td class="font-medium">{kindLabel}</td>
	<td>
		{#if row.editing}
			<input
				type="datetime-local"
				step="0.001"
				bind:value={draft}
				aria-label={t.timestampHeader}
				class="rounded border border-surface-300 bg-white px-2 py-1 text-sm dark:border-white/20 dark:bg-white/5"
				{onkeydown}
			/>
		{:else}
			{formatTimestamp(event.timestamp)}
		{/if}
	</td>
	<td class="font-mono">{event.timestamp}</td>
	<td>
		{event.driver_name ?? NO_VALUE}
		{#if event.kind === 'finish'}({event.tag}){/if}
	</td>
	<td class="font-mono">
		{#if event.rssi === null}{NO_VALUE}{:else}
			<RssiReading rssi={event.rssi} delta={event.rssi_delta} unit=" dBm" />
		{/if}
	</td>
	{#if auth.isAdmin}
		<td>
			<EditActions
				editing={row.editing}
				busy={row.busy}
				onedit={startEditing}
				ondelete={remove}
				onsave={save}
				oncancel={row.cancel}
			/>
		</td>
	{/if}
</tr>
