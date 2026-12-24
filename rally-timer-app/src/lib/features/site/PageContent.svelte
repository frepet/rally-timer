<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { Button, Textarea } from 'flowbite-svelte';

	import { api } from '$lib/api/apiClient';
	import { auth } from '$lib/stores/auth.svelte';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	/** A text page, which admins edit as markdown. */
	let { slug, content, html }: { slug: string; content: string; html: string } = $props();

	let editing = $state(false);
	let draft = $state('');
	const action = new UserAction();

	function startEditing(): void {
		draft = content;
		editing = true;
	}

	async function save(): Promise<void> {
		const saved = await action.run(async () => {
			await api.put(`/api/page/${slug}`, { content: draft });
			await invalidateAll();
		}, t.saveFailed);
		if (saved) editing = false;
	}
</script>

<div class="page page--narrow">
	<section class="panel panel-body sm:p-8">
		{#if editing}
			<div class="mb-3 flex gap-2">
				<Button size="sm" onclick={save} disabled={action.running}
					>{action.running ? t.saving : t.save}</Button
				>
				<Button
					size="sm"
					color="alternative"
					onclick={() => (editing = false)}
					disabled={action.running}>{t.cancel}</Button
				>
			</div>
			<Textarea
				bind:value={draft}
				aria-label={t.edit}
				class="mb-4 w-full font-mono text-sm"
				style="field-sizing: content; min-height: 8rem"
			/>
		{:else}
			{#if auth.isAdmin}
				<div class="mb-4 flex justify-end">
					<Button color="alternative" size="sm" onclick={startEditing}>{t.edit}</Button>
				</div>
			{/if}
			<div
				class="prose max-w-none dark:prose-invert prose-headings:font-bold prose-headings:tracking-wide prose-headings:uppercase prose-a:text-primary-600 dark:prose-a:text-primary-500 [&_:is(h1,h2,h3,h4)]:[font-family:var(--font-display)] [&_li]:my-0 [&_ol]:my-2 [&_ul]:my-2"
			>
				<!-- eslint-disable-next-line svelte/no-at-html-tags -->
				{@html html}
			</div>
		{/if}
	</section>
</div>
