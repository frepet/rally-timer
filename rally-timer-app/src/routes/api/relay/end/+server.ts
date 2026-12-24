import { error, json, type RequestEvent } from '@sveltejs/kit';

import { closingTime } from '$lib/domain/common/closingTime';
import { relayEndError, relayResumeError } from '$lib/domain/relay/adminRules';
import { throwIfNotAdmin } from '$lib/server/auth/keycloak';
import { requireMutableEvent } from '$lib/server/events/eventContext';
import {
	fetchLatestRelayPass,
	fetchRelayConfig,
	setRelayTimes
} from '$lib/server/relay/relayQueries';
import { inTransaction } from '$lib/server/transaction';

/** End the race: unfinished teams become DNF; later passes are ignored. */
export async function POST(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	const closedAt = await inTransaction(async (tx) => {
		const { id } = await requireMutableEvent(event.url, 'relay', tx);
		const config = await fetchRelayConfig(id, tx);
		const reason = relayEndError(config);
		if (reason) throw error(409, reason);
		const latestPass = await fetchLatestRelayPass(tx, id);
		const closed_at = closingTime(Date.now(), latestPass === null ? [] : [latestPass]);
		await setRelayTimes(tx, id, { ...config, closed_at });
		return closed_at;
	});
	return json({ closed_at: closedAt });
}

/** Undo an end: every pass is kept, so the race continues as if never ended. */
export async function DELETE(event: RequestEvent): Promise<Response> {
	await throwIfNotAdmin(event);
	await inTransaction(async (tx) => {
		const { id } = await requireMutableEvent(event.url, 'relay', tx);
		const config = await fetchRelayConfig(id, tx);
		const reason = relayResumeError(config);
		if (reason) throw error(409, reason);
		await setRelayTimes(tx, id, { ...config, closed_at: null });
	});
	return json({ resumed: true });
}
