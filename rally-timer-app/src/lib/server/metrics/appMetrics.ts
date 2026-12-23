import { counter, histogram, renderCounters, renderHistograms } from './prometheus';

/** Upper bounds, closer together where readings usually fall. */
const RSSI_BUCKETS_DBM = [-90, -80, -75, -70, -65, -60, -55, -50, -45, -40, -30];

/** Outcome: stored | duplicate | failed | unknown_gate. */
export const gatePasses = counter(
	'rally_timer_gate_passes_total',
	'Gate passes received, by gate and outcome.'
);

/** Without the id that was sent: anyone can make those up, and each would be a new series. */
export function countUnknownGatePass(): void {
	gatePasses.inc({ gate_id: 'unknown', result: 'unknown_gate' });
}

export const gateHeartbeats = counter(
	'rally_timer_gate_heartbeats_total',
	'Gate heartbeats received, by gate.'
);
/** Type: rally | training | rallycross. */
export const submissions = counter(
	'rally_timer_submissions_total',
	'Events submitted to championships, by event type.'
);

/** Signal strength (dBm, negative) of stored passes that report it. */
export const gatePassRssi = histogram(
	'rally_timer_gate_pass_rssi_dbm',
	'RSSI of stored gate passes in dBm, by gate.',
	RSSI_BUCKETS_DBM
);

/** Every counter and histogram above, also the ones without a value yet. */
export function renderAppMetrics(): string {
	return renderCounters() + renderHistograms();
}
