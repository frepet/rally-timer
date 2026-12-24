<script lang="ts">
	import { Button, Modal } from 'flowbite-svelte';
	import { SvelteSet } from 'svelte/reactivity';

	import { api, eventApi } from '$lib/api/apiClient';
	import type { Championship, SubmitEventRequest } from '$lib/contracts/championships';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	/** Submits an event to one or more championships. */
	let {
		open = $bindable(),
		eventId,
		eventName,
		endpoint,
		title,
		description,
		doneText,
		onsubmitted
	}: {
		open: boolean;
		eventId: number;
		eventName: string;
		endpoint: string;
		title: string;
		/** What submitting means for this type of event. */
		description: string;
		doneText: string;
		/** The event has been submitted and the user has closed the dialog. */
		onsubmitted: () => void;
	} = $props();

	let championships = $state.raw<Championship[]>([]);
	const chosen = new SvelteSet<string>();
	let submitted = $state(false);
	const submission = new UserAction();

	$effect(() => {
		if (!open) return;
		chosen.clear();
		submission.run(async () => (championships = await api.get('/api/championship')));
	});

	// Only now, as the page may take this dialog away once the event is locked.
	$effect(() => {
		if (open || !submitted) return;
		submitted = false;
		onsubmitted();
	});

	function toggle(id: string): void {
		if (!chosen.delete(id)) chosen.add(id);
	}

	async function submit(): Promise<void> {
		const body: SubmitEventRequest = { championship_ids: [...chosen] };
		submitted = await submission.run(() => eventApi(eventId).post(endpoint, body), t.submitFailed);
	}
</script>

<Modal {title} bind:open size="md" autoclose={false}>
	{#if submitted}
		<div class="space-y-4">
			<p class="font-medium text-green-600 dark:text-green-400">{doneText}</p>
			<div class="flex justify-end gap-2">
				<a href="/championships" class="link text-sm">{t.viewChampionships}</a>
				<Button color="alternative" onclick={() => (open = false)}>{t.close}</Button>
			</div>
		</div>
	{:else}
		<div class="space-y-4">
			<p class="warning-text">{description}</p>
			<div>
				<p class="field-label">{t.eventName}</p>
				<p class="font-semibold text-surface-900 dark:text-white">{eventName}</p>
			</div>
			<div>
				<p class="mb-2 text-sm font-medium">{t.submitToChampionshipLabel}</p>
				<ul class="max-h-48 space-y-1 overflow-y-auto">
					{#each championships as { id, name } (id)}
						<li>
							<label
								class="flex cursor-pointer items-center gap-2 rounded p-2 hover:bg-surface-50 dark:hover:bg-white/5"
							>
								<input
									type="checkbox"
									checked={chosen.has(id)}
									onchange={() => toggle(id)}
									class="rounded"
								/>
								<span>{name}</span>
							</label>
						</li>
					{:else}
						<li class="text-sm text-surface-500 dark:text-surface-400">
							{t.noChampionshipsYetCreate}
							<a href="/championships" class="link">{t.createOne}</a>
						</li>
					{/each}
				</ul>
			</div>
			<div class="modal-actions">
				<Button color="alternative" onclick={() => (open = false)}>{t.cancel}</Button>
				<Button onclick={submit} disabled={submission.running || chosen.size === 0}>
					{submission.running ? t.sending : t.send}
				</Button>
			</div>
		</div>
	{/if}
</Modal>
