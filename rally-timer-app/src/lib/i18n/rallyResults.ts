export const sv = {
	// Rally results
	rallyLeaderboard: 'Resultatlista Rally',
	stageLeaderboard: 'Resultatlista Sträcka',
	deltaPrevLabel: 'Δ föreg.',
	dnfStatLabel: (n: number) => `${n}xDNF`,
	dnfTimeHint: (penaltyS: number) =>
		`DNF-tid: långsammaste tiden i klassen på sträckan + ${penaltyS} s`,
	syntheticBadge: 'SYN',
	syntheticBadgeTitle: 'Uppskattad mållinjetid (Fixa DNF)',
	penaltyLabel: 'Tillägg',
	noResultsYet: 'Inga resultat än.',
	noStagesYet: 'Inga sträckor än.',

	// Stage picker
	stagePickerLabel: 'Välj sträcka',
	stagePrev: 'Föregående sträcka',
	stageNext: 'Nästa sträcka',
	stageStatusLive: 'Pågår',
	stageStatusUpcoming: 'Ej startad',
	stageStatusClosed: 'Klar',
	stageCounter: (i: number, n: number) => `${i} / ${n}`,
	stagesCompletedGroup: (n: number) => (n === 1 ? '1 sträcka klar' : `${n} sträckor klara`),
	noStageResultsYet: 'Inga sträckaresultat än.',
	resultsSubheading: 'Resultat',
	rxRatingColumn: 'Rating'
};

export const en: typeof sv = {
	// Rally results
	rallyLeaderboard: 'Rally leaderboard',
	stageLeaderboard: 'Stage leaderboard',
	deltaPrevLabel: 'Δ prev',
	dnfStatLabel: (n: number) => `${n}xDNF`,
	dnfTimeHint: (penaltyS: number) =>
		`DNF time: slowest time in the class on the stage + ${penaltyS} s`,
	syntheticBadge: 'SYN',
	syntheticBadgeTitle: 'Estimated finish time (Fix DNF)',
	penaltyLabel: 'Penalty',
	noResultsYet: 'No results yet.',
	noStagesYet: 'No stages yet.',

	// Stage picker
	stagePickerLabel: 'Choose stage',
	stagePrev: 'Previous stage',
	stageNext: 'Next stage',
	stageStatusLive: 'Live',
	stageStatusUpcoming: 'Not started',
	stageStatusClosed: 'Finished',
	stageCounter: (i: number, n: number) => `${i} / ${n}`,
	stagesCompletedGroup: (n: number) => (n === 1 ? '1 stage completed' : `${n} stages completed`),
	noStageResultsYet: 'No stage results yet.',
	resultsSubheading: 'Results',
	rxRatingColumn: 'Rating'
};
