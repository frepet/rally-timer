import { SvelteSet } from 'svelte/reactivity';

import { onGatePass } from '$lib/api/serverEvents';
import { playTone } from '$lib/audio/beep';
import { GATE_PASS_TONE } from '$lib/audio/tones';
import type { GatePassMessage } from '$lib/contracts/gates';
import { SECOND_MS } from '$lib/domain/common/duration';

const PASSING_MS = 2 * SECOND_MS;

export type LoggedPass = GatePassMessage & { id: number };

/** Watches all gates: logs and beeps for every pass. */
export class PassMonitor {
	/** The oldest passes are dropped to keep at most this many. */
	static readonly MAX_PASSES = 200;

	/** Oldest first. */
	passes = $state.raw<LoggedPass[]>([]);
	/** The gates that were passed a moment ago. */
	readonly passingIds = new SvelteSet<string>();
	#nextId = 0;

	/** Watches until the returned function is called. */
	connect(): () => void {
		return onGatePass((pass) => this.#record(pass));
	}

	#record(pass: GatePassMessage): void {
		this.passes = [...this.passes, { ...pass, id: this.#nextId++ }].slice(-PassMonitor.MAX_PASSES);
		this.passingIds.add(pass.gate_id);
		setTimeout(() => this.passingIds.delete(pass.gate_id), PASSING_MS);
		playTone(GATE_PASS_TONE);
	}
}
