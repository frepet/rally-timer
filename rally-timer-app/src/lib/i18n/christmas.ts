export const sv = {
	christmasThemeOn: 'Slå på jultema',
	christmasThemeOff: 'Slå av jultema',
	christmasGreeting: 'God Jul & Gott Nytt År!',
	christmasCountdown: (n: number) =>
		n === 0
			? 'Det är julafton idag! 🎅'
			: n === 1
				? '1 dag kvar till julafton'
				: `${n} dagar kvar till julafton`,
	christmasAdvent: (n: number) => `${n} av 4 adventsljus tända`,
	christmasTrainLabel: 'Julgran-expressen tuffar förbi',
	christmasLightsLabel: 'Julbelysning – klicka för discoläge'
};

export const en: typeof sv = {
	christmasThemeOn: 'Turn on Christmas theme',
	christmasThemeOff: 'Turn off Christmas theme',
	christmasGreeting: 'Merry Christmas & Happy New Year!',
	christmasCountdown: (n: number) =>
		n === 0
			? "It's Christmas Eve! 🎅"
			: n === 1
				? '1 day until Christmas Eve'
				: `${n} days until Christmas Eve`,
	christmasAdvent: (n: number) => `${n} of 4 advent candles lit`,
	christmasTrainLabel: 'The Christmas express chugging past',
	christmasLightsLabel: 'Christmas lights – click for disco mode'
};
