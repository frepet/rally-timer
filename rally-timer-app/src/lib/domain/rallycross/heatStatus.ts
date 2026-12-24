export type HeatStatus = 'pending' | 'running' | 'closed';

export function heatStatus(heat: {
	started_at: number | null;
	closed_at: number | null;
}): HeatStatus {
	// A heat whose order was entered by hand is closed without ever being started.
	if (heat.closed_at !== null) return 'closed';
	return heat.started_at === null ? 'pending' : 'running';
}
