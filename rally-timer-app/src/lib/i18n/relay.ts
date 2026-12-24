export const sv = {
	// Relay - common
	relayHeading: 'Stafett',
	relayStatusNotStarted: 'Ej startad',
	relayStatusRunning: 'Pågår',
	relayStatusFinished: 'Alla i mål',
	relayStatusClosed: 'Avslutad',
	relayFlagOut: 'Målflaggan har gått',
	relayRequired: (n: number) => `${n} varv`,
	relayColors: {
		red: 'Röd',
		blue: 'Blå',
		green: 'Grön',
		yellow: 'Gul',
		orange: 'Orange',
		purple: 'Lila',
		pink: 'Rosa',
		cyan: 'Turkos',
		black: 'Svart',
		white: 'Vit',
		brown: 'Brun',
		gray: 'Grå'
	},

	// Relay - config
	relayRequiredLaps: 'Antal varv',
	relayMinChange: 'Minsta förarbyte (s)',
	relayMinChangeHint:
		'En lagkamrats passering närmare än så efter lagets senaste godkända passering räknas inte (däckvärmning). Första passeringen efter fönstret startar förarens pass; nästa passering blir förarens första varv.',
	relayRulesLocked: 'Reglerna är låsta efter start. Grinden kan bytas om hårdvaran krånglar.',
	relayGateRunningWarning: 'Loppet pågår: utan grind registreras inga passeringar.',

	// Relay - teams
	relayTeamsHeading: 'Lag',
	relayAddTeam: 'Lägg till lag',
	relayTeamName: 'Lagnamn',
	relayTeamColor: 'Färg',
	relayDeleteTeam: 'Ta bort lag',
	relayDeleteTeamConfirm: (name: string) => `Ta bort laget ”${name}”?`,
	relayNoTeams: 'Inga lag ännu. Aktivera förare och lägg till lag.',
	relayNoMembers: 'Inga förare i laget ännu.',
	relayUnassignedWarning: (n: number) =>
		`${n} aktiva förare saknar lag – deras passeringar räknas inte.`,
	relayAddToTeam: 'Lägg i lag…',
	relayMoveTo: 'Flytta till…',
	relayRemoveMember: 'Ta bort ur laget',
	relayRosterHint: 'Ändringar i lagen gäller retroaktivt för alla förarens passeringar.',

	// Relay - race control
	relayStart: 'Starta loppet',
	relayStarting: 'Startar…',
	relayStartNeedsGate: 'Välj en grind innan start.',
	relayStartNeedsTeams: 'Lägg till minst ett lag innan start.',
	relayStartEmptyTeam: 'Varje lag behöver minst en förare.',
	relayStartedAt: (time: string) => `Startade ${time}`,
	relayEnd: 'Avsluta loppet',
	relayEndTitle: 'Avsluta loppet?',
	relayEndDescription:
		'Lag som inte gått i mål markeras DNF och senare passeringar räknas inte. Inget raderas – du kan återuppta loppet.',
	relayResume: 'Återuppta loppet',
	relayReset: 'Nollställ start',
	relayResetTitle: 'Nollställ starten?',
	relayResetDescription:
		'Loppet går tillbaka till ej startat och reglerna kan ändras igen. Passeringar raderas inte, men bara passeringar efter nästa start räknas.',

	// Relay - results
	relayStandings: 'Ställning',
	relayTeamColumn: 'Lag',
	relayChanges: 'Förarbyten',
	relayStints: 'Gånger körd',
	relayChangesCount: (n: number) => `${n} ${n === 1 ? 'byte' : 'byten'}`,
	relayDriveTime: 'Körtid',
	relayGap: 'Avstånd',
	relayNullified: 'Ogiltiga',
	relayNullifiedHint: 'Passeringar inom förarbytesfönstret som inte räknades',
	relayOnTrack: 'På banan',
	relayWaiting: 'Inga lag har anmälts ännu.'
};

export const en: typeof sv = {
	// Relay - common
	relayHeading: 'Relay',
	relayStatusNotStarted: 'Not started',
	relayStatusRunning: 'Running',
	relayStatusFinished: 'All finished',
	relayStatusClosed: 'Ended',
	relayFlagOut: 'Chequered flag is out',
	relayRequired: (n: number) => `${n} ${n === 1 ? 'lap' : 'laps'}`,
	relayColors: {
		red: 'Red',
		blue: 'Blue',
		green: 'Green',
		yellow: 'Yellow',
		orange: 'Orange',
		purple: 'Purple',
		pink: 'Pink',
		cyan: 'Cyan',
		black: 'Black',
		white: 'White',
		brown: 'Brown',
		gray: 'Grey'
	},

	// Relay - config
	relayRequiredLaps: 'Required laps',
	relayMinChange: 'Min. driver change (s)',
	relayMinChangeHint:
		"A teammate's crossing closer than this to the team's last accepted crossing does not count (tyre warming). The first crossing after the window starts the driver's stint; the next crossing is their first lap.",
	relayRulesLocked: 'Rules are locked after the start. The gate can be swapped if hardware fails.',
	relayGateRunningWarning: 'The race is running: without a gate no crossings are recorded.',

	// Relay - teams
	relayTeamsHeading: 'Teams',
	relayAddTeam: 'Add team',
	relayTeamName: 'Team name',
	relayTeamColor: 'Colour',
	relayDeleteTeam: 'Delete team',
	relayDeleteTeamConfirm: (name: string) => `Delete team “${name}”?`,
	relayNoTeams: 'No teams yet. Activate drivers and add teams.',
	relayNoMembers: 'No drivers in this team yet.',
	relayUnassignedWarning: (n: number) =>
		`${n} active ${n === 1 ? 'driver has' : 'drivers have'} no team – their crossings do not count.`,
	relayAddToTeam: 'Add to team…',
	relayMoveTo: 'Move to…',
	relayRemoveMember: 'Remove from team',
	relayRosterHint: "Team changes apply retroactively to all of the driver's crossings.",

	// Relay - race control
	relayStart: 'Start race',
	relayStarting: 'Starting…',
	relayStartNeedsGate: 'Choose a gate before starting.',
	relayStartNeedsTeams: 'Add at least one team before starting.',
	relayStartEmptyTeam: 'Every team needs at least one driver.',
	relayStartedAt: (time: string) => `Started ${time}`,
	relayEnd: 'End race',
	relayEndTitle: 'End the race?',
	relayEndDescription:
		'Teams that have not finished are marked DNF and later crossings do not count. Nothing is deleted – you can resume the race.',
	relayResume: 'Resume race',
	relayReset: 'Reset start',
	relayResetTitle: 'Reset the start?',
	relayResetDescription:
		'The race goes back to not started and the rules can change again. No crossings are deleted, but only crossings after the next start count.',

	// Relay - results
	relayStandings: 'Standings',
	relayTeamColumn: 'Team',
	relayChanges: 'Driver changes',
	relayStints: 'Times driven',
	relayChangesCount: (n: number) => `${n} ${n === 1 ? 'change' : 'changes'}`,
	relayDriveTime: 'Drive time',
	relayGap: 'Gap',
	relayNullified: 'Nullified',
	relayNullifiedHint: 'Crossings inside the driver change window that did not count',
	relayOnTrack: 'On track',
	relayWaiting: 'No teams have been entered yet.'
};
