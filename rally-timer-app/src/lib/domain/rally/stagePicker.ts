import type { StageStatus } from './display';

/** The stage to show first: the one being driven, else the latest result, else the next one. */
export function defaultStage(stages: { name: string; status: StageStatus }[]): string | null {
	const stage =
		stages.find(({ status }) => status === 'live') ??
		stages.findLast(({ status }) => status === 'closed') ??
		stages.at(0);
	return stage?.name ?? null;
}

// Previous/next navigation for the stage picker. Clamps at the ends: stages
// are chronological, so wrapping from the last back to the first would mislead.
export function stepStage(names: string[], active: string | null, delta: -1 | 1): string | null {
	if (!names.length) return null;
	const i = active === null ? -1 : names.indexOf(active);
	if (i === -1) return names[0];
	return names[Math.min(names.length - 1, Math.max(0, i + delta))];
}
