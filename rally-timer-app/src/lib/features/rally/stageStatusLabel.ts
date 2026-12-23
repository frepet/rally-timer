import type { StageStatus } from '$lib/domain/rally/display';
import { t } from '$lib/stores/locale.svelte';

/** A stage's status in the current language. */
export function stageStatusLabel(status: StageStatus): string {
	const labels: Record<StageStatus, string> = {
		live: t.stageStatusLive,
		upcoming: t.stageStatusUpcoming,
		closed: t.stageStatusClosed
	};
	return labels[status];
}
