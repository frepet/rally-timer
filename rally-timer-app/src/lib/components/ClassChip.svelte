<script lang="ts">
	import { classChipClass } from '$lib/ui/classColor';

	/** A driver class in its own colour; nothing when the driver has none. */
	let { name, class: extraClass = '' }: { name: string | null | undefined; class?: string } =
		$props();
</script>

{#if name}<span class="chip {classChipClass(name)} {extraClass}">{name}</span>{/if}
