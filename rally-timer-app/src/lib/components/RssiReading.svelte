<script lang="ts">
	import { formatSigned } from '$lib/domain/common/signed';
	import { rssiDeltaClass } from '$lib/ui/rssiColor';

	/** A signal strength and how it compares with the average, coloured when weak. */
	let { rssi, delta, unit = '' }: { rssi: number; delta: number | null; unit?: string } = $props();
</script>

{rssi}{unit}{#if delta !== null}&nbsp;(<span class={rssiDeltaClass(delta)}
		>{formatSigned(delta)}</span
	>){/if}
