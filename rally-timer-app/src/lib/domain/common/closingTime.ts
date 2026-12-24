/**
 * When something that is being timed ends: now, or its latest pass if the
 * clock of a gate runs ahead of the server's, so no pass already shown is cut off.
 */
export function closingTime(nowMs: number, passTimes: number[]): number {
	return Math.max(nowMs, ...passTimes);
}
