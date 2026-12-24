// Browser-only. Never call at module init time, only from event handlers or onMount.

import type { Tone } from './tones';

/** Fading in and out avoids a click at either end of the tone. */
const ATTACK_SEC = 0.005;
const RELEASE_SEC = 0.03;

let context: AudioContext | null = null;

function getContext(): AudioContext {
	context ??= new AudioContext();
	return context;
}

/**
 * Lets later tones play without a click. Call it from a user gesture, before
 * the first tone is due.
 */
export function primeAudio(): Promise<void> {
	return getContext().resume();
}

/** Plays a tone `delaySec` from now. Returns a function that cancels it. */
export function scheduleTone({ frequency, durationSec, gain }: Tone, delaySec = 0): () => void {
	const audio = getContext();
	const start = audio.currentTime + delaySec;
	const end = start + durationSec;

	const oscillator = new OscillatorNode(audio, { type: 'square', frequency });
	const volume = new GainNode(audio, { gain: 0 });
	oscillator.connect(volume).connect(audio.destination);

	volume.gain.setValueAtTime(0, start);
	volume.gain.linearRampToValueAtTime(gain, start + ATTACK_SEC);
	volume.gain.setValueAtTime(gain, end - RELEASE_SEC);
	volume.gain.linearRampToValueAtTime(0, end);
	oscillator.start(start);
	oscillator.stop(end);
	return () => oscillator.stop(0);
}

/** Plays a tone as soon as the browser allows it. */
export async function playTone(tone: Tone): Promise<void> {
	await primeAudio();
	scheduleTone(tone);
}

export function closeAudio(): void {
	context?.close();
	context = null;
}
