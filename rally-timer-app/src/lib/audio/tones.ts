/** `gain` is the volume, 0 to 1. */
export type Tone = { frequency: number; durationSec: number; gain: number };

/** One a second before a start. */
export const COUNTDOWN_TONE: Tone = { frequency: 880, durationSec: 0.35, gain: 0.5 };
export const GO_TONE: Tone = { frequency: 1000, durationSec: 0.6, gain: 0.6 };

/** Any pass, on the gates page. */
export const GATE_PASS_TONE: Tone = { frequency: 880, durationSec: 0.3, gain: 0.3 };

export const LAP_TONE: Tone = { frequency: 880, durationSec: 0.3, gain: 0.5 };
/** A pass that started the clock instead of completing a lap. */
export const OUT_LAP_TONE: Tone = { frequency: 440, durationSec: 0.2, gain: 0.35 };

/** Two falling notes, so that a finish can't be mistaken for the countdown. */
export const FINISH_CHIME: { tone: Tone; delaySec: number }[] = [
	{ tone: { frequency: 523, durationSec: 0.12, gain: 0.5 }, delaySec: 0 },
	{ tone: { frequency: 392, durationSec: 0.18, gain: 0.5 }, delaySec: 0.14 }
];
