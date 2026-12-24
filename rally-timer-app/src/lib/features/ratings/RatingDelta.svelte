<script lang="ts">
	import { formatSigned } from '$lib/domain/common/signed';

	/** A rating change, green or red; nothing when it is unknown. */
	let { delta, parentheses = false }: { delta: number | null | undefined; parentheses?: boolean } =
		$props();

	const colorClass = $derived.by(() => {
		if (!delta) return 'text-surface-500 dark:text-surface-400';
		return delta > 0 ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400';
	});
</script>

{#if delta != null}
	<span class={colorClass}>{parentheses ? `(${formatSigned(delta)})` : formatSigned(delta)}</span>
{/if}
