<script lang="ts">
	import { Button } from 'flowbite-svelte';
	import { TrashBinOutline } from 'flowbite-svelte-icons';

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
	import { UserAction } from '$lib/ui/userAction.svelte';

	import { deleteStageEvent, moveStageEvent } from './stageEventActions';

	/** One start or finish, whose time can be corrected. */
	let { event, onchanged }: { event: StageTimingEvent; onchanged: () => Promise<unknown> } =
		$props();

	const kindLabel = $derived(event.kind === 'start' ? t.kindStart : t.kindFinish);
	/** The time being entered; null while not editing. */
	let draft = $state<string | null>(null);
	const change = new UserAction();

	async function save(): Promise<void> {
		const timestamp = parseDateTimeInput(draft ?? '');
		if (timestamp === null) {
			alert(t.invalidDatetime);
			return;
		}
		const saved = await change.run(async () => {
			await moveStageEvent(event, timestamp);
			await onchanged();
		}, t.saveFailed);
		if (saved) draft = null;
	}

	function remove(): void {
		if (!confirm(t.deleteEventConfirm(kindLabel, event.id))) return;
		change.run(async () => {
			await deleteStageEvent(event);
			await onchanged();
		});
	}
</script>

<tr>
	<td class="font-medium">{kindLabel}</td>
	<td>
		{#if draft === null}
			{formatTimestamp(event.timestamp)}
		{:else}
			<input
				type="datetime-local"
				step="0.001"
				bind:value={draft}
				aria-label={t.timestampHeader}
				class="rounded border border-surface-300 bg-white px-2 py-1 text-sm dark:border-white/20 dark:bg-white/5"
			/>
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
			<div class="flex justify-end gap-2">
				{#if draft === null}
					<Button
						size="xs"
						color="alternative"
						onclick={() => (draft = toDateTimeInput(event.timestamp))}
					>
						{t.edit}
					</Button>
					<Button
						size="xs"
						color="red"
						onclick={remove}
						disabled={change.running}
						aria-label={t.delete}
					>
						<TrashBinOutline size="xs" />
					</Button>
				{:else}
					<Button size="xs" onclick={save} disabled={change.running}>{t.save}</Button>
					<Button size="xs" color="light" onclick={() => (draft = null)}>{t.cancel}</Button>
				{/if}
			</div>
		</td>
	{/if}
</tr>
