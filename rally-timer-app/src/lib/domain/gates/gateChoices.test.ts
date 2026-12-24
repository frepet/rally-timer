import { expect, it } from 'vitest';

import { gateChoices } from './gateChoices';

it('lists gates held elsewhere with who holds them, skipping the target stage', () => {
	const gates = [
		{ id: 'free', stage_id: null, assigned_event_id: null },
		{ id: 'own', stage_id: null, assigned_event_id: 1 },
		{ id: 'training', stage_id: null, assigned_event_id: 2, assigned_event_name: 'Sms test' },
		{
			id: 'otherRally',
			stage_id: 9,
			assigned_event_id: 3,
			assigned_event_name: 'Vinter',
			stage_name: 'SS1'
		},
		{ id: 'otherStage', stage_id: 5, assigned_event_id: 1, stage_name: 'SS2' },
		{ id: 'thisStage', stage_id: 4, assigned_event_id: 1, stage_name: 'SS1' }
	];
	const { free, held } = gateChoices(gates, 1, 4);
	expect(free.map((g) => g.id)).toEqual(['free', 'own']);
	expect(held.map((h) => [h.gate.id, h.holder])).toEqual([
		['training', 'Sms test'],
		['otherRally', 'Vinter (SS1)'],
		['otherStage', 'SS2']
	]);
	expect(gateChoices(gates, 2).free.map((g) => g.id)).toEqual(['free', 'training']);
});
