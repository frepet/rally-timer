export const sv = {
	navEvents: 'Evenemang',
	eventName: 'Evenemangets namn',
	eventType: 'Typ',
	eventCreate: 'Skapa evenemang',
	eventEmpty: 'Inga evenemang ännu.',
	eventManage: 'Administrera',
	eventResults: 'Visa och dela resultat',
	eventAuto: 'Senast skapade evenemang',
	eventHomepage: 'Startsida',
	eventLock: 'Lås evenemang',
	eventUnlock: 'Lås upp evenemang',
	eventLocked: 'Evenemanget är låst. Lås upp för att ändra.',
	eventSubmissionWarning:
		'Alla sträckor eller heat måste vara stängda och grinden bortkopplad. Inskickning låser evenemanget. Skickar du in igen skapas ännu ett resultat och rallybetyget påverkas igen.',
	eventLoadFailed: 'Kunde inte läsa evenemanget.',
	eventSearchLabel: 'Sök evenemang',
	eventSearchPlaceholder: 'Sök efter namn…',
	eventSearchEmpty: 'Inga evenemang matchar sökningen.',
	eventRename: 'Byt namn på evenemanget',
	eventRenameLocked: 'Lås upp evenemanget för att byta namn',
	eventDelete: 'Ta bort evenemang',
	eventDeleteLocked: 'Lås upp evenemanget för att ta bort det',
	eventDeleteConfirm: (name: string) => `Ta bort ”${name}”?`,
	eventDeleteDescription:
		'Alla sträckor, heat, deltagare och tider i evenemanget tas bort. Resultat som redan skickats till mästerskap finns kvar.',
	eventDeleting: 'Tar bort…'
};

export const en: typeof sv = {
	navEvents: 'Events',
	eventName: 'Event name',
	eventType: 'Type',
	eventCreate: 'Create event',
	eventEmpty: 'No events yet.',
	eventManage: 'Manage',
	eventResults: 'View and share results',
	eventAuto: 'Newest created event',
	eventHomepage: 'Homepage',
	eventLock: 'Lock event',
	eventUnlock: 'Unlock event',
	eventLocked: 'This event is locked. Unlock to make changes.',
	eventSubmissionWarning:
		'All stages or heats must be closed and the gate disconnected. Submitting locks the event. Submitting again creates another result and applies rally ratings again.',
	eventLoadFailed: 'Could not load the event.',
	eventSearchLabel: 'Search events',
	eventSearchPlaceholder: 'Search by name…',
	eventSearchEmpty: 'No events match your search.',
	eventRename: 'Rename event',
	eventRenameLocked: 'Unlock the event to rename it',
	eventDelete: 'Delete event',
	eventDeleteLocked: 'Unlock the event to delete it',
	eventDeleteConfirm: (name: string) => `Delete “${name}”?`,
	eventDeleteDescription:
		'All stages, heats, participants and times in this event will be removed. Results already submitted to championships are kept.',
	eventDeleting: 'Deleting…'
};
