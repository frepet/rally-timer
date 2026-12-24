<script lang="ts">
	import Stat from '$lib/components/Stat.svelte';
	import { formatGap } from '$lib/domain/common/duration';
	import { t } from '$lib/stores/locale.svelte';

	/** How far behind the leader and the driver in front someone is. */
	let { delta_p1, delta_prev }: { delta_p1: number | null; delta_prev: number | null } = $props();
</script>

<Stat label={t.deltaLeaderLabel}>{formatGap(delta_p1)}</Stat>
<Stat label={t.deltaPrevLabel}>{formatGap(delta_prev)}</Stat>
