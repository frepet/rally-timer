export const sv = {
	// Stage events page
	eventsForStage: (name: string) => `Händelser för ${name}`,
	noGateAssignedWarning:
		'Ingen grind tilldelad. Tilldela en grind från Sträckor-sidan för att ta emot RFID-händelser automatiskt.',
	timestampHeader: 'Tidsstämpel (lokal)',
	epochHeader: 'Epoch ms',
	driverTagHeader: 'Förare (tagg)',
	invalidDatetime: 'Ogiltigt datum/tid.',
	deleteEventConfirm: (kind: string, id: number) => `Ta bort ${kind} #${id}?`,
	kindFinish: 'Mål',
	kindStart: 'Start',

	// Stage start page
	activeClassLabel: 'Aktiv klass:',
	nextClassLabel: 'Nästa klass:',
	classDoneWaitingForStart: 'Klassen klar — tryck Start för nästa klass',
	nextClassPreview: 'Nästa klass',
	noMoreDrivers: 'Inga fler förare',
	upNext: 'Näst på tur',
	startOrder: 'Startordning',
	gapSecondsLabel: 'Mellanrum (s)',
	noGateForStage: 'Ingen grind tilldelad till denna sträcka.',
	startButton: 'Start',
	stopButton: 'Stoppa',
	enableSoundButton: 'Aktivera ljud',
	finishBeepLabel: 'Målpip',
	finishBeepHint: 'Spelar en signal när en bil passerar målgrinden',
	startWholeClassLabel: 'Starta hela klassen samtidigt',
	speechClassDone: (cls: string, next: string) => `Klass ${cls} klar. Nästa klass: ${next}`,
	speechNextDriver: (name: string) => `Nästa förare: ${name}`,
	speechNextClass: (cls: string, count: number) => `Nästa klass: ${cls}, ${count} förare`,
	speechStageStarted: 'Sträckan startad',
	speechStageStopped: 'Sträckan stoppad',
	noStageEvents: 'Inga händelser än.',
	eventKindHeader: 'Typ',
	driversRemaining: (n: number) => `${n} kvar`
};

export const en: typeof sv = {
	// Stage events page
	eventsForStage: (name: string) => `Events for ${name}`,
	noGateAssignedWarning:
		'No gate assigned. Assign a gate from the Stages page to receive RFID events automatically.',
	timestampHeader: 'Timestamp (local)',
	epochHeader: 'Epoch ms',
	driverTagHeader: 'Driver (tag)',
	invalidDatetime: 'Invalid date/time.',
	deleteEventConfirm: (kind: string, id: number) => `Delete ${kind} #${id}?`,
	kindFinish: 'Finish',
	kindStart: 'Start',

	// Stage start page
	activeClassLabel: 'Active class:',
	nextClassLabel: 'Next class:',
	classDoneWaitingForStart: 'Class done — press Start for the next class',
	nextClassPreview: 'Next class',
	noMoreDrivers: 'No more drivers',
	upNext: 'Up next',
	startOrder: 'Start order',
	gapSecondsLabel: 'Gap (s)',
	noGateForStage: 'No gate assigned to this stage.',
	startButton: 'Start',
	stopButton: 'Stop',
	enableSoundButton: 'Enable sound',
	finishBeepLabel: 'Finish beep',
	finishBeepHint: 'Plays a tone when a car passes the finish gate',
	startWholeClassLabel: 'Start whole class together',
	speechClassDone: (cls: string, next: string) => `Class ${cls} done. Next class: ${next}`,
	speechNextDriver: (name: string) => `Next driver: ${name}`,
	speechNextClass: (cls: string, count: number) => `Next class: ${cls}, ${count} drivers`,
	speechStageStarted: 'Stage started',
	speechStageStopped: 'Stage stopped',
	noStageEvents: 'No events yet.',
	eventKindHeader: 'Type',
	driversRemaining: (n: number) => `${n} remaining`
};
