import { eventApi } from '$lib/api/apiClient';
import { t } from '$lib/stores/locale.svelte';
import type { UserAction } from '$lib/ui/userAction.svelte';

/** Deletes the lap that a pass completed, if the user confirms it. */
export async function deleteLap(
	action: UserAction,
	eventId: number,
	gateEventId: number,
	refresh: () => Promise<unknown>
): Promise<void> {
	if (!confirm(t.trainingDeleteLapConfirm)) return;
	await action.run(async () => {
		await eventApi(eventId).delete(`/api/training/event/${gateEventId}`);
		await refresh();
	}, t.trainingDeleteLapFailed);
}
