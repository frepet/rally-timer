export const sv = {
	// Championships page
	noChampionshipsYet: 'Inga mästerskap än.',
	createFirstChampionship: 'Skapa ditt första mästerskap',
	renameChampionshipTitle: 'Byt namn på mästerskap',
	deleteChampionshipTitle: 'Ta bort mästerskap',
	starChampionship: 'Sätt som standardmästerskap',
	unstarChampionship: 'Ta bort som standardmästerskap',
	newChampionship: 'Nytt mästerskap',
	championshipName: 'Mästerskapsnamn',
	loadingStandings: 'Laddar tabell…',
	standingsLoadFailed: 'Tabellen kunde inte hämtas.',
	noResultsSubmitRally: 'Inga poänggivande resultat än. Skicka in ett rally för att se tabellen.',
	goToManage: 'Gå till Hantera →',
	pointsHeader: 'Poäng',
	positionHeader: 'Plac',
	deleteChampionshipConfirm: (name: string) =>
		`Ta bort mästerskapet "${name}"? Detta går inte att ångra.`,
	removeRallyFromChampionshipConfirm: (name: string) =>
		`Ta bort evenemanget "${name}" från det här mästerskapet?`,

	// Rally admin
	submitToChampionshipButton: 'Skicka till mästerskap',

	// Submit to championship modal
	submitRallyModal: 'Skicka rally till mästerskap',
	rallySubmitted: 'Rally inskickat!',
	viewChampionships: 'Visa mästerskap →',
	submitToChampionshipLabel: 'Skicka till mästerskap',
	noChampionshipsYetCreate: 'Inga mästerskap än.',
	createOne: 'Skapa ett →',
	submittedEventNotFound: 'Eventet hittades inte'
};

export const en: typeof sv = {
	// Championships page
	noChampionshipsYet: 'No championships yet.',
	createFirstChampionship: 'Create your first championship',
	renameChampionshipTitle: 'Rename championship',
	deleteChampionshipTitle: 'Delete championship',
	starChampionship: 'Set as default championship',
	unstarChampionship: 'Remove as default championship',
	newChampionship: 'New championship',
	championshipName: 'Championship name',
	loadingStandings: 'Loading standings…',
	standingsLoadFailed: 'The standings could not be loaded.',
	noResultsSubmitRally: 'No point-scoring results yet. Submit a rally to see the standings.',
	goToManage: 'Go to Manage →',
	pointsHeader: 'Points',
	positionHeader: 'Pos',
	deleteChampionshipConfirm: (name: string) =>
		`Delete championship "${name}"? This cannot be undone.`,
	removeRallyFromChampionshipConfirm: (name: string) =>
		`Remove event "${name}" from this championship?`,

	// Rally admin
	submitToChampionshipButton: 'Submit to championship',

	// Submit to championship modal
	submitRallyModal: 'Submit rally to championship',
	rallySubmitted: 'Rally submitted!',
	viewChampionships: 'View championships →',
	submitToChampionshipLabel: 'Submit to championship',
	noChampionshipsYetCreate: 'No championships yet.',
	createOne: 'Create one →',
	submittedEventNotFound: 'The event was not found'
};
