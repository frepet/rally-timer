type ChoosableGate = {
	stage_id: number | null;
	assigned_event_id?: number | null;
	assigned_event_name?: string | null;
	stage_name?: string | null;
};

export type HeldGate<T> = { gate: T; holder: string };

/**
 * Gates an event can pick for a target (a rally stage, or the event itself when
 * stageId is null): `free` ones assign directly, `held` ones are owned by another
 * event or another stage and must be released first. A gate already on the
 * target stage is in neither list.
 */
export function gateChoices<T extends ChoosableGate>(
	gates: T[],
	eventId: number,
	stageId: number | null = null
): { free: T[]; held: HeldGate<T>[] } {
	const free: T[] = [];
	const held: HeldGate<T>[] = [];
	for (const g of gates) {
		const ownEvent = g.assigned_event_id == null || g.assigned_event_id === eventId;
		if (ownEvent && g.stage_id === null) free.push(g);
		else if (ownEvent && g.stage_id === stageId) continue;
		else held.push({ gate: g, holder: gateHolderLabel(g, eventId) });
	}
	return { free, held };
}

function gateHolderLabel(g: ChoosableGate, eventId: number): string {
	const stage = g.stage_name ?? (g.stage_id !== null ? `#${g.stage_id}` : null);
	if (g.assigned_event_id == null || g.assigned_event_id === eventId) return stage ?? '';
	const event = g.assigned_event_name ?? `#${g.assigned_event_id}`;
	return stage ? `${event} (${stage})` : event;
}
