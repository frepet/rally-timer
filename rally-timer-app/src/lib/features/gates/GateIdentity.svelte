<script lang="ts">
	import type { Gate } from '$lib/contracts/gates';
	import { NO_VALUE } from '$lib/domain/common/duration';

	let { gate }: { gate: Gate } = $props();
</script>

<div class="font-medium">{gate.name ?? NO_VALUE}</div>
<div class="font-mono text-xs opacity-60">{gate.id}</div>
