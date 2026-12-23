export const sv = {
	// Gates page
	justNow: 'just nu',
	agoSuffix: 'sedan',
	enterGateName: 'Ange nytt namn på grinden:',
	unassignGateConfirm: (name: string) => `Koppla bort grinden "${name}" från sträckan?`,
	deleteGateConfirm: (name: string) => `Ta bort grinden "${name}"? Detta går inte att ångra.`,
	registeredGates: 'Registrerade grindar',
	autoUpdates: 'Uppdateras automatiskt var 5:e sekund',
	noGatesRegistered: 'Inga grindar registrerade. Grindar visas här när de ansluter.',
	statusHeader: 'Status',
	gateOnline: 'Online',
	gateOffline: 'Offline',
	gateRejected: 'Nekad',
	nameIdHeader: 'Namn / ID',
	assignedStageHeader: 'Tilldelad till',
	lastSeenHeader: 'Senast sedd',
	unassigned: 'Ej tilldelad',
	pendingGatesHeading: 'Väntar på godkännande',
	acceptGate: 'Godkänn',
	rejectGate: 'Neka',
	acceptGateConfirm: (name: string) => `Godkänn grinden "${name}"? Den kan då skicka händelser.`,
	rejectGateConfirm: (name: string) => `Neka grinden "${name}"? Den kan inte skicka händelser.`,
	livePassageConsole: 'Live passagekonsol',
	passageConsoleDescription:
		'Varje grindpassage visas här i realtid. Vifta med en RFID-tagg vid en grind för att testa skanning — raden för grinden ovan blinkar och en post läggs till nedan med dess RSSI.',
	waitingForPassages: 'Väntar på grindpassager…',
	noRssi: 'ingen RSSI',

	// Rally admin
	gateMovedToStage: (id: number) => ` Grinden flyttades till sträcka #${id}.`,
	unassignGateFromStageConfirm: (name: string) =>
		`Koppla bort grinden "${name}" från denna sträcka?`,
	gateHeldGroup: 'Används på annat håll',
	gateMoveTitle: 'Flytta grinden?',
	gateMoveBody: (name: string, holder: string) =>
		`Grinden "${name}" används just nu av ${holder}. Flyttar du den hit slutar den registrera passager där.`,
	gateMoveConfirm: 'Flytta hit',
	gateMoving: 'Flyttar…',
	gateMoveFailed: 'Kunde inte flytta grinden:',
	disconnectGateTitle: 'Koppla bort grind',
	noGateAssigned: 'Ingen grind tilldelad',
	gateLabel: 'Grind',
	finishGate: 'Mållinjegrind',
	chooseGate: '— Välj grind —',
	gateCooldownLabel: 'Cooldown (s)'
};

export const en: typeof sv = {
	// Gates page
	justNow: 'just now',
	agoSuffix: 'ago',
	enterGateName: 'Enter new name for the gate:',
	unassignGateConfirm: (name: string) => `Disconnect gate "${name}" from the stage?`,
	deleteGateConfirm: (name: string) => `Delete gate "${name}"? This cannot be undone.`,
	registeredGates: 'Registered gates',
	autoUpdates: 'Auto-updates every 5 seconds',
	noGatesRegistered: 'No gates registered. Gates appear here when they connect.',
	statusHeader: 'Status',
	gateOnline: 'Online',
	gateOffline: 'Offline',
	gateRejected: 'Rejected',
	nameIdHeader: 'Name / ID',
	assignedStageHeader: 'Assigned to',
	lastSeenHeader: 'Last seen',
	unassigned: 'Unassigned',
	pendingGatesHeading: 'Awaiting approval',
	acceptGate: 'Accept',
	rejectGate: 'Reject',
	acceptGateConfirm: (name: string) => `Accept gate "${name}"? It will be able to send events.`,
	rejectGateConfirm: (name: string) => `Reject gate "${name}"? It will not be able to send events.`,
	livePassageConsole: 'Live passage console',
	passageConsoleDescription:
		'Every gate passage is shown here in real time. Wave an RFID tag at a gate to test scanning — the gate row above flashes and an entry is added below with its RSSI.',
	waitingForPassages: 'Waiting for gate passages…',
	noRssi: 'no RSSI',

	// Rally admin
	gateMovedToStage: (id: number) => ` Gate moved to stage #${id}.`,
	unassignGateFromStageConfirm: (name: string) => `Disconnect gate "${name}" from this stage?`,
	gateHeldGroup: 'In use elsewhere',
	gateMoveTitle: 'Move gate?',
	gateMoveBody: (name: string, holder: string) =>
		`Gate "${name}" is currently used by ${holder}. Moving it here stops it recording passes there.`,
	gateMoveConfirm: 'Move here',
	gateMoving: 'Moving…',
	gateMoveFailed: 'Could not move the gate:',
	disconnectGateTitle: 'Disconnect gate',
	noGateAssigned: 'No gate assigned',
	gateLabel: 'Gate',
	finishGate: 'Finish line gate',
	chooseGate: '— Choose gate —',
	gateCooldownLabel: 'Cooldown (s)'
};
