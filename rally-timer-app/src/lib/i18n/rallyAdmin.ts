export const sv = {
	// Rally admin
	deleteStageConfirm: 'Ta bort denna sträcka? Detta tar även bort alla dess händelser.',
	closeStageConfirm:
		'Stäng denna sträcka?\n\n• DNF-tilläggstider tilldelas förare utan målgång.\n• Grinden kopplas bort och flyttas till nästa sträcka.',
	stageClosedStatus: (count: number, moved: string) =>
		`Sträcka stängd — ${count} DNF-tillägg tilldelat.${moved}`,
	currentRally: 'Aktuellt rally',
	penaltyButton: 'Tillägg',
	fixDnfButtonRally: 'Fix DNF',
	addMissingDnfsButton: 'Lägg till saknade DNF',
	addMissingDnfsConfirm:
		'Lägger till starttider och DNF-händelser för förare som saknas på sträckor de inte deltog i. Fortsätta?',
	addMissingDnfsDone: (starts: number, dnfs: number) =>
		`${starts} starter och ${dnfs} DNF-händelser tillagda.`,
	clearRallyButton: 'Rensa rally',
	stagesHeading: 'Sträckor',
	stageNameAriaLabel: 'Sträckanamn',
	renameStageTitle: 'Byt namn på sträcka',
	openStartTitle: 'Öppna start',
	selectGateFirst: 'Välj grind först',
	closeStageButton: 'Stäng sträcka',
	eventsButton: 'Händelser',
	addStage: 'Lägg till',

	// Penalty modal
	penaltyModal: 'Tillägg',
	stageLabel: 'Sträcka',
	noFinishers: 'Inga målgångare på denna sträcka.',
	penaltySeconds: 'Tillägg (sekunder)',
	removePenaltyHint: 'Sätt till 0 för att ta bort tillägget.',
	removePenalty: 'Ta bort tillägg',
	applyPenalty: 'Tillämpa tillägg',

	// Clear rally modal
	clearRallyModal: 'Rensa rally',
	clearRallyDescription:
		'Detta tar bort alla sträckor och deras händelser. Förare och grindar behålls. Inskickade rallyn påverkas inte.',

	// Fix DNF modal
	fixDnfModal: 'Fixa missade målgångar',
	fixDnfNoDnfs: 'Inga DNF hittades i nuvarande rallydata.',
	fixDnfApply: 'Tillämpa',
	fixDnfFixing: 'Fixar…',
	fixDnfFailed: 'Misslyckades:',
	currentPenalty: (seconds: number) => `Nuvarande straff: +${seconds} s`,
	stageNamePlaceholder: 'SS1'
};

export const en: typeof sv = {
	// Rally admin
	deleteStageConfirm: 'Delete this stage? This will also delete all its events.',
	closeStageConfirm:
		'Close this stage?\n\n• DNF time penalties will be assigned to drivers without a finish.\n• The gate will be disconnected and moved to the next stage.',
	stageClosedStatus: (count: number, moved: string) =>
		`Stage closed — ${count} DNF penalty/penalties assigned.${moved}`,
	currentRally: 'Current rally',
	penaltyButton: 'Penalty',
	fixDnfButtonRally: 'Fix DNF',
	addMissingDnfsButton: 'Add missing DNFs',
	addMissingDnfsConfirm:
		'This will add start events and DNFs for drivers missing from stages they did not participate in. Continue?',
	addMissingDnfsDone: (starts: number, dnfs: number) =>
		`Added ${starts} starts and ${dnfs} DNF events.`,
	clearRallyButton: 'Clear rally',
	stagesHeading: 'Stages',
	stageNameAriaLabel: 'Stage name',
	renameStageTitle: 'Rename stage',
	openStartTitle: 'Open start',
	selectGateFirst: 'Select gate first',
	closeStageButton: 'Close stage',
	eventsButton: 'Events',
	addStage: 'Add stage',

	// Penalty modal
	penaltyModal: 'Penalty',
	stageLabel: 'Stage',
	noFinishers: 'No finishers on this stage.',
	penaltySeconds: 'Penalty (seconds)',
	removePenaltyHint: 'Set to 0 to remove the penalty.',
	removePenalty: 'Remove penalty',
	applyPenalty: 'Apply penalty',

	// Clear rally modal
	clearRallyModal: 'Clear rally',
	clearRallyDescription:
		'This will delete all stages and their events. Drivers and gates are kept. Submitted rallies are not affected.',

	// Fix DNF modal
	fixDnfModal: 'Fix missed finishes',
	fixDnfNoDnfs: 'No DNFs found in current rally data.',
	fixDnfApply: 'Apply',
	fixDnfFixing: 'Fixing…',
	fixDnfFailed: 'Failed:',
	currentPenalty: (seconds: number) => `Current penalty: +${seconds} s`,
	stageNamePlaceholder: 'SS1'
};
