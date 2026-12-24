export const sv = {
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
	noClasses: 'Inga klasser än.'
};

export const en: typeof sv = {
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
	noClasses: 'No classes yet.'
};
