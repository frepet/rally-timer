import type { GatePassMessage } from '$lib/contracts/gates';
import type { StageFlowMessage } from '$lib/contracts/rally';

import { pgChannel } from './pgChannel';

/** Every stored gate pass, as it arrives. */
export const gatePassChannel = pgChannel<GatePassMessage>('gate_events');
/** Starts scheduled or cancelled on a stage. */
export const stageFlowChannel = pgChannel<StageFlowMessage>('stage_flow');
