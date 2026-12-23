<script lang="ts">
	import { EyeOutline, TrashBinOutline } from 'flowbite-svelte-icons';

	import { eventApiUrl } from '$lib/api/eventUrl';
	import type { HeatSummary } from '$lib/contracts/rallycross';
	import { t } from '$lib/stores/locale.svelte';
	import { UserAction } from '$lib/ui/userAction.svelte';

	import HeatStatusBadge from './HeatStatusBadge.svelte';
	import type { RallycrossAdmin } from './rallycrossAdmin.svelte';

	let { rallycross, heats }: { rallycross: RallycrossAdmin; heats: HeatSummary[] } = $props();

	const deleting = new UserAction();

	function deleteHeat({ id, number }: HeatSummary): void {
		if (confirm(t.rxDeleteHeatConfirm(number)))
			deleting.run(() => rallycross.deleteHeat(id), t.rxDeleteHeatFailed);
	}
</script>

<section class="panel panel-body">
	<h3 class="section-heading mb-3 font-semibold">{t.rxHeatsHeading}</h3>
	<ul class="space-y-1">
		{#each heats as heat (heat.id)}
			<li class="rounded px-2 py-1.5 text-sm odd:bg-surface-50 dark:odd:bg-white/5">
				<div class="flex items-center justify-between">
					<div class="flex items-center gap-2">
						<span class="font-medium">{t.rxHeatLabel(heat.number)}</span>
						<HeatStatusBadge {heat} />
					</div>
					<div class="flex items-center gap-1">
						<a
							href={eventApiUrl(`/rallycross/heat/${heat.id}`, rallycross.eventId)}
							class="rounded p-1 text-surface-400 hover:bg-surface-100 hover:text-surface-700 dark:hover:bg-white/10 dark:hover:text-surface-200"
							aria-label={t.rxViewEvents}
							title={t.rxViewEvents}
						>
							<EyeOutline size="xs" />
						</a>
						<button
							type="button"
							class="rounded p-1 text-surface-400 hover:bg-surface-100 hover:text-red-500 dark:hover:bg-white/10 dark:hover:text-red-400"
							onclick={() => deleteHeat(heat)}
							disabled={deleting.running}
							aria-label={t.delete}
							title={t.delete}
						>
							<TrashBinOutline size="xs" />
						</button>
					</div>
				</div>
				{#if heat.closed_at === null && heat.drivers.length}
					<p class="hint mt-0.5 text-xs">{heat.drivers.map((driver) => driver.name).join(', ')}</p>
				{/if}
			</li>
		{/each}
	</ul>
</section>
