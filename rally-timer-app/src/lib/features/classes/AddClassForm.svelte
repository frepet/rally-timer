<script lang="ts">
	import { Button, Input } from 'flowbite-svelte';

	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import { createClass } from './classActions';

	let { onadded }: { onadded: () => Promise<unknown> } = $props();

	const DEFAULT_PRIORITY = 0;
	let name = $state('');
	let priority = $state(DEFAULT_PRIORITY);
	const addition = new UserAction();

	async function add(e: SubmitEvent): Promise<void> {
		e.preventDefault();
		const added = await addition.run(async () => {
			await createClass({ name: name.trim(), start_priority: priority });
			await onadded();
		});
		if (!added) return;
		name = '';
		priority = DEFAULT_PRIORITY;
	}
</script>

<section class="panel panel-body">
	<h2 class="panel-title mb-4">{t.addClass}</h2>
	<form class="flex flex-wrap items-end gap-3" onsubmit={add}>
		<div class="min-w-48 flex-1">
			<Input bind:value={name} placeholder={t.className} aria-label={t.className} />
		</div>
		<div class="w-28">
			<Input
				bind:value={priority}
				type="number"
				required
				placeholder={t.priority}
				aria-label={t.priority}
				title={t.startPriorityTitle}
			/>
		</div>
		<Button type="submit" class="w-32" disabled={addition.running || !name.trim()}>
			{addition.running ? t.adding : t.add}
		</Button>
	</form>
</section>
