/** A closed stage has no gate, and everyone who started on it already has a time. */
export function startSequenceError(stage: { is_closed: boolean }): string | null {
	return stage.is_closed ? 'The stage is closed' : null;
}
