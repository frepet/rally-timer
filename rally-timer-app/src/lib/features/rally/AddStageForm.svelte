<script lang="ts">
	import { Button, Input } from 'flowbite-svelte';

	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	let { onadd }: { onadd: (name: string) => Promise<unknown> } = $props();

	let name = $state('');
	const adding = new UserAction();

	async function add(event: SubmitEvent): Promise<void> {
		event.preventDefault();
		if (name.trim() && (await adding.run(() => onadd(name.trim())))) name = '';
	}
</script>

<form
	onsubmit={add}
	class="mt-4 grid grid-cols-1 gap-3 border-t border-surface-200 pt-4 md:grid-cols-2 dark:border-white/10"
>
	<Input bind:value={name} aria-label={t.stageNameAriaLabel} placeholder={t.stageNamePlaceholder} />
	<Button type="submit" class="w-full md:w-32" disabled={adding.running}>{t.addStage}</Button>
</form>
