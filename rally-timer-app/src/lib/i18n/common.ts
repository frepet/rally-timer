export const sv = {
	// Common actions
	save: 'Spara',
	saving: 'Sparar…',
	cancel: 'Avbryt',
	edit: 'Redigera',
	delete: 'Ta bort',
	add: 'Lägg till',
	adding: 'Lägger till…',
	create: 'Skapa',
	creating: 'Skapar…',
	rename: 'Byt namn',
	assign: 'Tilldela',
	disconnect: 'Koppla bort',
	close: 'Stäng',
	send: 'Skicka',
	sending: 'Skickar…',
	clearAction: 'Rensa',
	clearing: 'Rensar…',
	applying: 'Tillämpar…',

	// Common labels
	name: 'Namn',
	priority: 'Prioritet',
	active: 'Aktiv',
	inactive: 'Inaktiv',
	actions: 'Åtgärder',
	tag: 'Tagg',
	cannotBeUndone: 'Detta går inte att ångra.',

	// Rally results
	totalLabel: 'Total',

	// Stage picker
	ratingLabel: 'Rating',
	ratingDeltaLabel: 'Δ Rating',

	// Championships page
	driverHeader: 'Förare',

	// Classes page

	// Rally admin,
	actionFailed: 'Åtgärden misslyckades:',
	saveFailed: 'Kunde inte spara:',
	clearFailed: 'Kunde inte rensa:',
	submitFailed: 'Inskickning misslyckades:',
	dnf: 'DNF',
	deltaLeaderLabel: 'Δ P1',
	lapsColumn: 'Varv',
	bestLapColumn: 'Bästa varv',
	medianLapColumn: 'Medianvarv',
	lapsDown: (n: number) => `+${n} varv`
};

export const en: typeof sv = {
	// Common actions
	save: 'Save',
	saving: 'Saving…',
	cancel: 'Cancel',
	edit: 'Edit',
	delete: 'Delete',
	add: 'Add',
	adding: 'Adding…',
	create: 'Create',
	creating: 'Creating…',
	rename: 'Rename',
	assign: 'Assign',
	disconnect: 'Disconnect',
	close: 'Close',
	send: 'Send',
	sending: 'Sending…',
	clearAction: 'Clear',
	clearing: 'Clearing…',
	applying: 'Applying…',

	// Common labels
	name: 'Name',
	priority: 'Priority',
	active: 'Active',
	inactive: 'Inactive',
	actions: 'Actions',
	tag: 'Tag',
	cannotBeUndone: 'This cannot be undone.',

	// Rally results
	totalLabel: 'Total',

	// Stage picker
	ratingLabel: 'Rating',
	ratingDeltaLabel: 'Δ Rating',

	// Championships page
	driverHeader: 'Driver',

	// Classes page

	// Rally admin,
	actionFailed: 'The action failed:',
	saveFailed: 'Could not save:',
	clearFailed: 'Could not clear:',
	submitFailed: 'Submit failed:',
	dnf: 'DNF',
	deltaLeaderLabel: 'Δ P1',
	lapsColumn: 'Laps',
	bestLapColumn: 'Best lap',
	medianLapColumn: 'Median lap',
	lapsDown: (n: number) => `+${n} ${n === 1 ? 'lap' : 'laps'}`
};
