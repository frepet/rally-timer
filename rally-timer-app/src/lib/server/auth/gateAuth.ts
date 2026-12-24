import crypto from 'node:crypto';
import { error, type RequestEvent } from '@sveltejs/kit';

import type { GateStatus } from '$lib/contracts/gates';
import { MINUTE_MS } from '$lib/domain/common/duration';

import { isAuthSkipped } from './skipAuth';

/** How far a gate's clock may differ from ours before a signature is refused. */
const MAX_CLOCK_SKEW_MS = MINUTE_MS;

/**
 * Verify an Ed25519 request signature.
 * The signed message is `{timestampMs}\n{body}` encoded as UTF-8.
 * Returns false on any error (invalid base64, wrong key format, etc.)
 */
export function verifyGateSignature(
	publicKeyPem: string,
	timestampMs: number,
	body: string,
	signatureB64: string
): boolean {
	try {
		const pubKey = crypto.createPublicKey({ key: publicKeyPem, format: 'pem', type: 'spki' });
		const message = Buffer.from(`${timestampMs}\n${body}`);
		const sig = Buffer.from(signatureB64, 'base64');
		return crypto.verify(null, message, pubKey, sig);
	} catch {
		return false;
	}
}

export type GateCredentials = { public_key: string | null; status: GateStatus };

/**
 * Authenticate a gate request using Ed25519.
 *
 * - Gate must have a public_key → 403 if not (gate needs to re-register)
 * - status must be 'accepted' → 403 otherwise
 * - X-Gate-Timestamp within ±60 s → 401 otherwise
 * - X-Gate-Signature must be a valid Ed25519 sig over `{ts}\n{body}` → 401 otherwise
 */
export async function requireGateCrypto(
	event: RequestEvent,
	gate: GateCredentials,
	body: string
): Promise<void> {
	if (isAuthSkipped()) return;

	if (!gate.public_key) {
		throw error(403, 'Gate has no public key — please re-register');
	}

	if (gate.status !== 'accepted') {
		throw error(403, 'Gate not yet accepted by an admin');
	}

	const tsHeader = event.request.headers.get('x-gate-timestamp');
	const sigHeader = event.request.headers.get('x-gate-signature');

	if (!tsHeader || !sigHeader) {
		throw error(401, 'Missing gate signature headers');
	}

	const ts = Number(tsHeader);
	if (!Number.isInteger(ts) || Math.abs(Date.now() - ts) > MAX_CLOCK_SKEW_MS) {
		throw error(401, 'Gate timestamp out of window');
	}

	if (!verifyGateSignature(gate.public_key, ts, body, sigHeader)) {
		throw error(401, 'Invalid gate signature');
	}
}
