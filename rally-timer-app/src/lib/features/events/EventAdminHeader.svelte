<script lang="ts">
	import { Button } from 'flowbite-svelte';
	import { LockOpenOutline, LockOutline, TrashBinOutline } from 'flowbite-svelte-icons';
	import { goto } from '$app/navigation';

	import { api } from '$lib/api/apiClient';
	import ConfirmModal from '$lib/components/ConfirmModal.svelte';
	import EditableName from '$lib/components/EditableName.svelte';
	import type { AppEvent } from '$lib/domain/events/events';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	/** An event's name, and what an admin can do to an event of any type. */
	let { event, onchanged }: { event: AppEvent; onchanged: () => Promise<unknown> } = $props();

	const path = $derived(`/api/events/${event.id}`);
	const locking = new UserAction();
	const deleting = new UserAction();
	let deleteModalOpen = $state(false);

	async function update(change: Partial<Pick<AppEvent, 'name' | 'is_locked'>>): Promise<void> {
		await api.patch(path, change);
		await onchanged();
	}

	async function deleteEvent(): Promise<void> {
		const deleted = await deleting.run(() => api.delete(path));
		deleteModalOpen = false;
		if (deleted) await goto('/events');
	}
</script>

<section class="panel panel-body">
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div class="min-w-0 space-y-2">
			<a class="link text-sm" href="/events">← {t.navEvents}</a>
			<div class="flex flex-wrap items-center gap-3">
				<EditableName
					name={event.name}
					inputLabel={t.eventName}
					editLabel={t.eventRename}
					editable={auth.isAdmin}
					disabled={event.is_locked}
					disabledTitle={t.eventRenameLocked}
					onsave={(name) => update({ name })}
				>
					<h1 class="page-title break-words">{event.name}</h1>
				</EditableName>
				{#if event.is_locked}
					<span class="chip"><LockOutline class="h-3 w-3" />{t.eventLocked}</span>
				{/if}
			</div>
		</div>
		<div class="flex flex-wrap gap-2">
			<Button color="alternative" size="sm" href="/events/{event.id}">{t.eventResults}</Button>
			<!-- A training is locked by submitting it. -->
			{#if auth.isAdmin && event.type !== 'training'}
				<Button
					color="alternative"
					size="sm"
					class="gap-1.5"
					disabled={locking.running}
					onclick={() => locking.run(() => update({ is_locked: !event.is_locked }))}
				>
					{#if event.is_locked}
						<LockOpenOutline size="sm" />{t.eventUnlock}
					{:else}
						<LockOutline size="sm" />{t.eventLock}
					{/if}
				</Button>
			{/if}
			{#if auth.isAdmin}
				<Button
					color="red"
					outline
					size="sm"
					class="gap-1.5"
					disabled={event.is_locked}
					title={event.is_locked ? t.eventDeleteLocked : t.eventDelete}
					onclick={() => (deleteModalOpen = true)}
				>
					<TrashBinOutline size="sm" />
					{t.eventDelete}
				</Button>
			{/if}
		</div>
	</div>
</section>

<ConfirmModal
	bind:open={deleteModalOpen}
	title={t.eventDeleteConfirm(event.name)}
	description={t.eventDeleteDescription}
	warning={t.cannotBeUndone}
	confirmLabel={t.eventDelete}
	busyLabel={t.eventDeleting}
	busy={deleting.running}
	onconfirm={deleteEvent}
/>
