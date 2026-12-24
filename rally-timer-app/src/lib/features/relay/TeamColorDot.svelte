<script lang="ts">
	let { color, class: size = 'h-3 w-3' }: { color: string; class?: string } = $props();
</script>

<span
	class="inline-block shrink-0 rounded-full ring-1 ring-black/20 dark:ring-white/30 {size}"
	style:background-color={color}
></span>
