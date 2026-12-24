import type { AppEvent } from './events';

/** Why an event can't be renamed; `locked` is what it is to be after the change. */
export function eventRenameError(event: AppEvent, locked: boolean): string | null {
	return event.is_locked && locked ? 'Unlock the event before editing' : null;
}

export function eventLockError(
	event: AppEvent,
	locked: boolean,
	hasAssignedGate = false
): string | null {
	if (event.type === 'training' && locked)
		return 'Training events can only be locked by submission';
	if (locked && hasAssignedGate) return 'Release all gates before locking';
	return null;
}

/** Why a training event can't be submitted yet, or null. */
export function trainingSubmissionError(hasAssignedGate: boolean, lapCount: number): string | null {
	if (hasAssignedGate) return 'Release the gate before submitting';
	if (lapCount === 0) return 'There are no completed laps to submit';
	return null;
}

/** Why an event with stages or heats can't be submitted yet, or null. */
export function eventSubmissionError(
	closedStages: boolean[],
	hasAssignedGate: boolean
): string | null {
	if (closedStages.length === 0) return 'There are no stages or heats to submit';
	if (closedStages.some((closed) => !closed)) return 'Close every stage or heat before submitting';
	if (hasAssignedGate) return 'Release all gates before submitting';
	return null;
}

// Deleting cascades to stages, heats, participants and timing data; submitted
// championship results survive (their event_id is set to NULL).
export function eventDeleteError(event: AppEvent, hasAssignedGate: boolean): string | null {
	if (event.is_locked) return 'Unlock the event before deleting it';
	if (hasAssignedGate) return 'Release all gates before deleting';
	return null;
}

/** Whether every stage or heat is closed and no gate is held, as submission requires. */
export function eventReadyToSubmit(closedStages: boolean[], hasAssignedGate: boolean): boolean {
	return eventSubmissionError(closedStages, hasAssignedGate) === null;
}
