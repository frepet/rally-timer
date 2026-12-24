export const sv = {
	// Drivers page
	deleteDriverConfirm: (name: string) =>
		`Ta bort ${name}? Förarens tider försvinner från alla tävlingar. Inskickade resultat finns kvar.`,
	addDriver: 'Lägg till förare',
	driverName: 'Namn',
	classLabel: 'Klass',
	selectClass: 'Välj klass…',
	rfidTag: 'RFID-tagg',
	keepTimesWithNewTag: 'Behåll tiderna från den gamla taggen',
	waitingForGate: 'Väntar på grind...',
	scanTag: 'Skanna tagg…',
	gateCapture: 'Grindfångst',
	manualEntry: 'Manuell inmatning',
	addAutomatically: 'Lägg till automatiskt',
	lastCaptured: 'Senast fångad:',
	cancelCapture: 'Avbryt fångst',
	driversHeading: 'Förare',
	driverClassAriaLabel: 'Förarklass',

	// Rally admin
	activeDriversButton: 'Aktiva förare',

	// Active drivers modal
	activeDriversModal: 'Aktiva förare',
	searchDriversPlaceholder: 'Sök förare...',
	noMatches: 'Inga träffar.',
	noDrivers: 'Inga förare.',
	manageAddDrivers: 'Hantera / lägg till förare →',
	driversLoadFailed: 'Förarna kunde inte hämtas'
};

export const en: typeof sv = {
	// Drivers page
	deleteDriverConfirm: (name: string) =>
		`Delete ${name}? Their times disappear from every event. Submitted results are kept.`,
	addDriver: 'Add driver',
	driverName: 'Driver name',
	classLabel: 'Class',
	selectClass: 'Select class…',
	rfidTag: 'RFID tag',
	keepTimesWithNewTag: 'Keep the times from the old tag',
	waitingForGate: 'Waiting for gate...',
	scanTag: 'Scan tag…',
	gateCapture: 'Gate capture',
	manualEntry: 'Manual entry',
	addAutomatically: 'Add automatically',
	lastCaptured: 'Last captured:',
	cancelCapture: 'Cancel capture',
	driversHeading: 'Drivers',
	driverClassAriaLabel: 'Driver class',

	// Rally admin
	activeDriversButton: 'Active drivers',

	// Active drivers modal
	activeDriversModal: 'Active drivers',
	searchDriversPlaceholder: 'Search drivers...',
	noMatches: 'No matches.',
	noDrivers: 'No drivers.',
	manageAddDrivers: 'Manage / add drivers →',
	driversLoadFailed: 'The drivers could not be loaded'
};
