export const sv = {
	// Classes page
	addClass: 'Lägg till klass',
	classesHeading: 'Klasser',
	className: 'Klassnamn',
	startPriorityTitle: 'Startprioritet — högre nummer startar först',
	startPriorityHigherNote: 'Högre nummer = startar först',
	startPriorityAriaLabel: 'Startprioritet',
	deleteClassConfirm: (name: string, driverWarning: string) =>
		`Ta bort klassen "${name}"?${driverWarning}\n\nInskickade rallyresultat bevaras.`,
	deleteClassDriverWarning: (count: number) =>
		`\n\nDetta tar även bort ${count} förare och deras pågående starttider.`,

	// Drivers page
	deleteDriverConfirm: (name: string) =>
		`Ta bort ${name}? Förarens tider försvinner från alla tävlingar. Inskickade resultat finns kvar.`,
	addDriver: 'Lägg till förare',
	driverName: 'Namn',
	classLabel: 'Klass',
	selectClass: 'Välj klass…',
	rfidTag: 'RFID-tagg',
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
	noClasses: 'Inga klasser än.'
};

export const en: typeof sv = {
	// Classes page
	addClass: 'Add class',
	classesHeading: 'Classes',
	className: 'Class name',
	startPriorityTitle: 'Start priority — higher number starts first',
	startPriorityHigherNote: 'Higher number = starts first',
	startPriorityAriaLabel: 'Start priority',
	deleteClassConfirm: (name: string, driverWarning: string) =>
		`Delete class "${name}"?${driverWarning}\n\nSubmitted rally results are preserved.`,
	deleteClassDriverWarning: (count: number) =>
		`\n\nThis will also delete ${count} driver(s) and their active start times.`,

	// Drivers page
	deleteDriverConfirm: (name: string) =>
		`Delete ${name}? Their times disappear from every event. Submitted results are kept.`,
	addDriver: 'Add driver',
	driverName: 'Driver name',
	classLabel: 'Class',
	selectClass: 'Select class…',
	rfidTag: 'RFID tag',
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
	noClasses: 'No classes yet.'
};
