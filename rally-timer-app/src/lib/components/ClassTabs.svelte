<script lang="ts" generics="T extends { className: string }">
	import { TabItem, Tabs } from 'flowbite-svelte';
	import type { Snippet } from 'svelte';

	/** One tab for each driver class, the first one open. */
	let { groups, children }: { groups: T[]; children: Snippet<[T]> } = $props();
</script>

<Tabs style="underline" class="m-0" classes={{ content: 'p-0' }}>
	{#each groups as group (group.className)}
		<TabItem title={group.className} open={group.className === groups[0].className} class="p-0">
			{@render children(group)}
		</TabItem>
	{/each}
</Tabs>
