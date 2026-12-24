import { type HeatStatus, heatStatus } from './heatStatus';

type HeatTimes = Parameters<typeof heatStatus>[0];

/** An event has at most one running heat. */
export function heatCreateError(heatIsRunning: boolean): string | null {
	return heatIsRunning ? 'Close the active heat first' : null;
}

const NOT_PENDING: Record<Exclude<HeatStatus, 'pending'>, string> = {
	running: 'The heat has already started',
	closed: 'The heat is already closed'
};

export function heatStartError(
	heat: HeatTimes,
	gateId: string | null,
	otherHeatIsRunning: boolean
): string | null {
	const status = heatStatus(heat);
	if (status !== 'pending') return NOT_PENDING[status];
	if (gateId === null) return 'Assign a gate before starting';
	return heatCreateError(otherHeatIsRunning);
}

export function heatCloseError(heat: HeatTimes): string | null {
	const status = heatStatus(heat);
	if (status === 'pending') return 'The heat has not started';
	return status === 'closed' ? NOT_PENDING.closed : null;
}

/** Only a heat that was run without a gate gets its order entered by hand. */
export function heatCloseByHandError(heat: HeatTimes): string | null {
	const status = heatStatus(heat);
	if (status === 'running') return 'A started heat cannot be closed by hand';
	return status === 'closed' ? NOT_PENDING.closed : null;
}

/** The gate of a running heat has to stay, or its passes would be lost. */
export function rallycrossGateChangeError(heatIsRunning: boolean): string | null {
	return heatIsRunning ? 'Close the active heat before changing gates' : null;
}
