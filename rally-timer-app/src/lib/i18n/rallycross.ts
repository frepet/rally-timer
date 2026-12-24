export const sv = {
	// Rallycross - common
	rxHeading: 'Rallycross',
	rxStatusNotStarted: 'Ej startat',
	rxStatusInProgress: 'Pågår',
	rxStatusDone: 'Klar',
	rxStatusHeatInProgress: (n: number) => `Heat ${n} pågår`,
	rxStatusHeatsRun: (n: number) => `${n} heat körda`,
	rxHeatLabel: (n: number) => `Heat ${n}`,

	// Rallycross - config
	rxMaxPerHeat: 'Max per heat',
	rxAssignGateFirst: 'Tilldela en grind för att hantera heat.',

	// Rallycross - leaderboard / heat list
	rxHeatsHeading: 'Heat',
	rxOverallStandings: 'Sammanlagd ställning',
	rxPoints: 'Poäng',
	rxBestTime: 'Bästa tid',
	rxWaitingForHeats: 'Väntar på att heat ska köras.',

	// Rallycross - clear modal
	rxClearHeading: 'Rensa rallycross',
	rxClearDescription:
		'Alla heat och resultat tas bort, grinden kopplas från och inställningarna återställs. Grindens passager sparas.',

	// Rallycross - heat management
	rxCloseHeat: 'Stäng heat',
	rxClosingHeat: 'Stänger…',
	rxRequiredLaps: (n: number) => `Krav: ${n} varv`,
	rxWaitingForDrivers: 'Väntar på förare att passera grinden…',
	rxDeltaColumn: 'Diff',
	rxStartHeat: 'Starta heat',
	rxAnnounceFinishers: 'Läs upp målgång',
	moveUp: 'Flytta upp',
	moveDown: 'Flytta ner',
	rxStartingHeat: 'Startar…',
	rxAssignGateBeforeStart: 'Tilldela en grind i inställningar innan start.',
	rxCreateNextHeat: 'Skapa nästa heat',
	rxSuggestedGroups: 'Förslag baserat på ställning:',
	rxGroupLabel: (n: number) => `Grupp ${n}`,
	rxSelectDrivers: (selected: number, max: number) => `Välj förare (${selected} av max ${max}):`,
	rxTooManyDrivers: (max: number) => `Max ${max} förare per heat. Avmarkera några.`,
	rxCreateHeat: (n: number) => `Skapa heat (${n} förare)`,
	rxCloseHeatTitle: 'Stäng heat',
	rxCloseHeatDescription: (laps: number) =>
		`Förare som inte slutfört ${laps} varv får DNF och rankas efter antal körda varv.`,
	rxCreateFailed: 'Kunde inte skapa heat:',
	rxStartFailed: 'Kunde inte starta heat:',
	rxCloseFailed: 'Kunde inte stänga heat:',
	rxDeleteHeatConfirm: (n: number) => `Ta bort Heat ${n}? Detta går inte att ångra.`,
	rxDeleteHeatFailed: 'Kunde inte ta bort heat:',
	rxSubmitModal: 'Skicka rallycross till mästerskap',
	rxSubmitted: 'Rallycross inskickat!',

	// Rallycross - manual finish order
	rxManualOrder: 'Manuell ordning',
	rxManualOrderTitle: 'Manuell målgångsordning',
	rxManualOrderHint: 'Ordna förarna i den ordning de korsade mållinjen. Överst = 1:a plats.',
	rxSaveOrder: 'Spara ordning',
	rxSavingOrder: 'Sparar…',
	rxManualCloseFailed: 'Kunde inte spara ordning:',

	// Rallycross - gate events detail page
	rxViewEvents: 'Händelser',
	rxEventsPageTitle: (n: number) => `Heat ${n} — händelser`,
	rxEventsBack: '← Rallycross',
	rxPassTime: 'Klockslag',
	rxPassFromStart: 'Från start',
	rxPassDelta: 'Delta',
	rxPassCounted: 'Räknad',
	rxPassFiltered: 'Cooldown',
	rxPassAfterFinish: 'Efter målgång',
	rxNoEvents: 'Inga passager registrerade',
	rxHeatNeverStarted: 'Heat ej startat — inga händelser att visa',
	rxNoGateConfigured: 'Ingen grind konfigurerad',
	rxHeatStarted: (time: string) => `Start: ${time}`,
	rxHeatCount: (n: number) => `${n} heat`
};

export const en: typeof sv = {
	// Rallycross - common
	rxHeading: 'Rallycross',
	rxStatusNotStarted: 'Not started',
	rxStatusInProgress: 'In progress',
	rxStatusDone: 'Done',
	rxStatusHeatInProgress: (n: number) => `Heat ${n} in progress`,
	rxStatusHeatsRun: (n: number) => `${n} heat${n === 1 ? '' : 's'} run`,
	rxHeatLabel: (n: number) => `Heat ${n}`,

	// Rallycross - config
	rxMaxPerHeat: 'Max per heat',
	rxAssignGateFirst: 'Assign a gate to manage heats.',

	// Rallycross - leaderboard / heat list
	rxHeatsHeading: 'Heats',
	rxOverallStandings: 'Overall standings',
	rxPoints: 'Points',
	rxBestTime: 'Best time',
	rxWaitingForHeats: 'Waiting for heats to run.',

	// Rallycross - clear modal
	rxClearHeading: 'Clear rallycross',
	rxClearDescription:
		'All heats and results will be removed, the gate is disconnected and the settings are reset. The passes at the gate are kept.',

	// Rallycross - heat management
	rxCloseHeat: 'Close heat',
	rxClosingHeat: 'Closing…',
	rxRequiredLaps: (n: number) => `Required: ${n} lap${n === 1 ? '' : 's'}`,
	rxWaitingForDrivers: 'Waiting for drivers to pass the gate…',
	rxDeltaColumn: 'Gap',
	rxStartHeat: 'Start heat',
	rxAnnounceFinishers: 'Announce finishers',
	moveUp: 'Move up',
	moveDown: 'Move down',
	rxStartingHeat: 'Starting…',
	rxAssignGateBeforeStart: 'Assign a gate in settings before starting.',
	rxCreateNextHeat: 'Create next heat',
	rxSuggestedGroups: 'Suggested groups based on standings:',
	rxGroupLabel: (n: number) => `Group ${n}`,
	rxSelectDrivers: (selected: number, max: number) => `Select drivers (${selected} of max ${max}):`,
	rxTooManyDrivers: (max: number) => `Max ${max} drivers per heat. Deselect some.`,
	rxCreateHeat: (n: number) => `Create heat (${n} driver${n === 1 ? '' : 's'})`,
	rxCloseHeatTitle: 'Close heat',
	rxCloseHeatDescription: (laps: number) =>
		`Drivers who have not completed ${laps} lap${laps === 1 ? '' : 's'} get a DNF and are ranked by laps completed.`,
	rxCreateFailed: 'Could not create heat:',
	rxStartFailed: 'Could not start heat:',
	rxCloseFailed: 'Could not close heat:',
	rxDeleteHeatConfirm: (n: number) => `Delete Heat ${n}? This cannot be undone.`,
	rxDeleteHeatFailed: 'Could not delete heat:',
	rxSubmitModal: 'Submit rallycross to championship',
	rxSubmitted: 'Rallycross submitted!',

	// Rallycross - manual finish order
	rxManualOrder: 'Manual order',
	rxManualOrderTitle: 'Manual finish order',
	rxManualOrderHint: 'Arrange drivers in the order they crossed the finish line. Top = 1st place.',
	rxSaveOrder: 'Save order',
	rxSavingOrder: 'Saving…',
	rxManualCloseFailed: 'Could not save order:',

	// Rallycross - gate events detail page
	rxViewEvents: 'Events',
	rxEventsPageTitle: (n: number) => `Heat ${n} — events`,
	rxEventsBack: '← Rallycross',
	rxPassTime: 'Clock',
	rxPassFromStart: 'From start',
	rxPassDelta: 'Delta',
	rxPassCounted: 'Counted',
	rxPassFiltered: 'Cooldown',
	rxPassAfterFinish: 'After the finish',
	rxNoEvents: 'No passes recorded',
	rxHeatNeverStarted: 'Heat not started — no events to show',
	rxNoGateConfigured: 'No gate configured',
	rxHeatStarted: (time: string) => `Start: ${time}`,
	rxHeatCount: (n: number) => (n === 1 ? '1 heat' : `${n} heats`)
};
