export const sv = {
	// Actions
	save: 'Spara',
	saving: 'Sparar…',
	cancel: 'Avbryt',
	edit: 'Redigera',
	delete: 'Ta bort',
	add: 'Lägg till',
	adding: 'Lägger till…',
	create: 'Skapa',
	creating: 'Skapar…',
	starting: 'Startar…',
	rename: 'Byt namn',
	assign: 'Tilldela',
	disconnect: 'Koppla bort',
	close: 'Stäng',
	send: 'Skicka',
	sending: 'Skickar…',
	clearAction: 'Rensa',
	clearing: 'Rensar…',
	applying: 'Tillämpar…',

	// Labels
	name: 'Namn',
	priority: 'Prioritet',
	actions: 'Åtgärder',
	eventsButton: 'Händelser',
	tag: 'Tagg',
	cannotBeUndone: 'Detta går inte att ångra.',

	// Failures
	actionFailed: 'Åtgärden misslyckades:',
	saveFailed: 'Kunde inte spara:',
	clearFailed: 'Kunde inte rensa:',
	submitFailed: 'Inskickning misslyckades:',

	// Result columns
	totalLabel: 'Total',
	ratingLabel: 'Rating',
	ratingDeltaLabel: 'Δ Rating',
	driverHeader: 'Förare',
	classHeader: 'Klass',
	rssiHeader: 'RSSI',
	pointsHeader: 'Poäng',
	dnf: 'DNF',
	deltaLeaderLabel: 'Δ P1',
	lapsColumn: 'Varv',
	bestLapColumn: 'Bästa varv',
	medianLapColumn: 'Medianvarv',
	lapsDown: (n: number) => `+${n} varv`
};

export const en: typeof sv = {
	// Actions
	save: 'Save',
	saving: 'Saving…',
	cancel: 'Cancel',
	edit: 'Edit',
	delete: 'Delete',
	add: 'Add',
	adding: 'Adding…',
	create: 'Create',
	creating: 'Creating…',
	starting: 'Starting…',
	rename: 'Rename',
	assign: 'Assign',
	disconnect: 'Disconnect',
	close: 'Close',
	send: 'Send',
	sending: 'Sending…',
	clearAction: 'Clear',
	clearing: 'Clearing…',
	applying: 'Applying…',

	// Labels
	name: 'Name',
	priority: 'Priority',
	actions: 'Actions',
	eventsButton: 'Events',
	tag: 'Tag',
	cannotBeUndone: 'This cannot be undone.',

	// Failures
	actionFailed: 'The action failed:',
	saveFailed: 'Could not save:',
	clearFailed: 'Could not clear:',
	submitFailed: 'Submit failed:',

	// Result columns
	totalLabel: 'Total',
	ratingLabel: 'Rating',
	ratingDeltaLabel: 'Δ Rating',
	driverHeader: 'Driver',
	classHeader: 'Class',
	rssiHeader: 'RSSI',
	pointsHeader: 'Points',
	dnf: 'DNF',
	deltaLeaderLabel: 'Δ P1',
	lapsColumn: 'Laps',
	bestLapColumn: 'Best lap',
	medianLapColumn: 'Median lap',
	lapsDown: (n: number) => `+${n} ${n === 1 ? 'lap' : 'laps'}`
};
